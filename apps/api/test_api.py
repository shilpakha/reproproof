import json
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

import httpx
import main

draft = json.loads(
    (Path(__file__).resolve().parents[2] / "docs/design/api.md")
    .read_text()
    .split("```json")[1]
    .split("```")[0]
)


class Cases(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=main.app),
            base_url="https://fixture",
            headers={"Authorization": "Bearer fixture"},
        )
        self.addAsyncCleanup(self.client.aclose)
        main.rates.clear()
        for name, value in [("key", "dummy"), ("backend", "https://fixture.invalid")]:
            self.enterContext(patch.object(main, name, value))
        self.api = self.enterContext(patch.object(main, "upstream"))
        self.api.return_value = {"id": "user"}

    async def test_public(self):
        for path in ["/health", "/docs", "/openapi.json"]:
            self.assertEqual((await self.client.get(path)).status_code, 200)
        self.client.headers.clear()
        response = await self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "name": "ReproProof API", "version": main.app.version,
            "status": "running", "docs": "/docs", "health": "/health",
        })
        self.assertEqual((await self.client.get("/v1/cases")).status_code, 401)

    async def test_create(self):
        self.api.side_effect = [{"id": "user"}, {"version": 1}]
        result = await self.client.post("/v1/cases", json=draft)
        self.assertEqual(result.status_code, 201, result.text)
        self.assertEqual(result.headers["etag"], '"1"')
        self.assertEqual(self.api.call_args.args[2]["payload"], draft)

    async def test_errors(self):
        for payload in [
            dict(draft, steps=[]),
            dict(draft, steps=draft["steps"] * 67),
            dict(draft, owner_id="private-marker"),
            dict(draft, steps=[{"action": "unknown"}]),
            dict(draft, assertion=dict(draft["assertion"], expected="1000")),
        ]:
            r = await self.client.post("/v1/cases", json=payload)
            self.assertEqual(r.status_code, 422, r.text)
            self.assertNotIn("private-marker", r.text)
        for data, typ, status in [
            ("bad", "text/plain", 415),
            ("{", "application/json", 400),
            ("x" * 1048577, "application/json", 413),
        ]:
            r = await self.client.post(
                "/v1/cases", content=data, headers={"content-type": typ}
            )
            self.assertEqual(r.status_code, status)

    async def test_stale(self):
        path = "/v1/cases/" + str(uuid4())
        self.assertEqual((await self.client.patch(path, json=draft)).status_code, 428)
        self.api.side_effect = [{"id": "user"}, main.HTTPException(412)]
        r = await self.client.patch(path, headers={"If-Match": '"1"'}, json=draft)
        self.assertEqual(r.status_code, 412)
        self.assertEqual(r.json()["code"], "VERSION_CONFLICT")

    async def test_limit(self):
        for n in range(61):
            r = await self.client.post("/v1/recordings/validate", json=draft)
            self.assertEqual(r.status_code, 200 if n < 60 else 429)

    async def test_origin_policy(self):
        for origin, expected in [
            (main.origin, 200),
            ("https://untrusted.invalid", 400),
        ]:
            result = await self.client.options(
                "/v1/cases",
                headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "PATCH",
                    "Access-Control-Request-Headers": "authorization,if-match",
                },
            )
            self.assertEqual(result.status_code, expected)

    async def test_invalid_session(self):
        self.api.side_effect = main.HTTPException(401)
        result = await self.client.get("/v1/cases")
        self.assertEqual(result.status_code, 401)
        self.assertEqual(self.api.await_count, 1)
        self.assertEqual(self.api.call_args.args[0], "/auth/v1/user")
