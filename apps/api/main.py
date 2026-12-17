"""ReproProof case API. Supabase Auth and PostgREST both receive the caller's token."""

import os
import re
from collections import defaultdict, deque
from time import monotonic
from typing import Literal
from uuid import UUID, uuid4

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, model_validator
from starlette.exceptions import HTTPException as WebError

app = FastAPI(
    title="ReproProof API",
    version="0.1.0",
    description="Signed-in case management for the demo-store checkout fixture. Replay is not active.",
)
origin = "https://reproproof.vercel.app"
backend = os.environ.get("SUPABASE_URL", "").rstrip("/")
key = os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
codes = {
    400: "INVALID_JSON",
    401: "AUTH_REQUIRED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    405: "METHOD_NOT_ALLOWED",
    409: "CONFLICT",
    412: "VERSION_CONFLICT",
    413: "TOO_LARGE",
    415: "JSON_REQUIRED",
    422: "INVALID_INPUT",
    428: "VERSION_REQUIRED",
    429: "RATE_LIMIT",
    500: "INTERNAL_ERROR",
    503: "SERVICE_UNAVAILABLE",
}


def problem(req, status):
    return JSONResponse(
        {
            "code": codes.get(status, "REQUEST_FAILED"),
            "requestId": req.state.rid,
            "message": {
                412: "Reload the case and compare changes before retrying.",
                428: "Send If-Match with the quoted current version.",
            }.get(status, "Request could not be completed."),
        },
        status,
        headers={"WWW-Authenticate": "Bearer"} if status == 401 else {},
    )


@app.exception_handler(WebError)
async def error(req, exc):
    return problem(req, exc.status_code)


@app.exception_handler(RequestValidationError)
async def validation(req, exc):
    return problem(
        req, 400 if any(e["type"] == "json_invalid" for e in exc.errors()) else 422
    )


@app.middleware("http")
async def limit_body(req: Request, call_next):
    req.state.rid = str(uuid4())
    try:
        if req.method in ("POST", "PATCH"):
            if (
                req.headers.get("content-type", "").split(";")[0].strip().lower()
                != "application/json"
            ):
                return problem(req, 415)
            # Count streamed bytes before parsing even when Content-Length is omitted.
            data = bytearray()
            async for chunk in req.stream():
                if len(data) + len(chunk) > 1048576:
                    return problem(req, 413)
                data.extend(chunk)
            # Starlette's cached request middleware forwards the cached body.
            req._body = bytes(data)
        result = await call_next(req)
    except Exception:  # noqa: BLE001 - redact unexpected failures at the HTTP boundary
        return problem(req, 500)
    result.headers["X-Request-ID"] = req.state.rid
    result.headers["Cache-Control"] = "no-store"
    return result


app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin, "http://localhost:3000"],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "If-Match"],
    expose_headers=["ETag", "X-Request-ID"],
)


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Button(Strict):
    role: Literal["button"]
    name: Literal[
        "Add headphones",
        "Open reviews",
        "Close reviews",
        "Apply SAVE10",
        "View delivery help",
        "Close help",
        "Go to checkout",
        "Checkout",
    ]


class Target(Strict):
    testId: Literal["coupon", "gift", "page", "delivery"]


class Step(Strict):
    action: Literal["click", "fill", "select", "check", "navigate"]
    locator: Button | Target
    value: str | None = None
    route: str | None = None

    @model_validator(mode="after")
    def allowed(self):
        target = self.locator.testId if isinstance(self.locator, Target) else "button"
        if (self.action, target, self.value, self.route) not in {
            ("click", "button", None, None),
            ("fill", "coupon", "SAVE10", None),
            ("select", "delivery", "standard", None),
            ("select", "delivery", "express", None),
            ("check", "gift", None, None),
            ("navigate", "page", None, "cart"),
            ("navigate", "page", None, "checkout"),
        }:
            raise ValueError("Unsupported action")
        return self


class Total(Strict):
    testId: Literal["total"]


class Assertion(Strict):
    checkpoint: Literal["checkout"]
    target: Total
    expected: str = Field(pattern=r"^₹?([0-9]{1,8}|[0-9]{1,3}(,[0-9]{3}){1,2})$")
    observed: str = Field(pattern=r"^₹?([0-9]{1,8}|[0-9]{1,3}(,[0-9]{3}){1,2})$")

    @model_validator(mode="after")
    def mismatch(self):
        if self.expected.translate(str.maketrans("", "", "₹,")).lstrip(
            "0"
        ) == self.observed.translate(str.maketrans("", "", "₹,")).lstrip("0"):
            raise ValueError("Expected mismatch")
        return self


class Draft(Strict):
    title: str = Field(min_length=1, max_length=200, pattern=r"^[^\x00-\x1f\x7f]+$")
    fixtureId: Literal["demo-store"]
    seed: Literal["cart-01"]
    steps: list[Step] = Field(min_length=1, max_length=200)
    assertion: Assertion

    @model_validator(mode="after")
    def title_present(self):
        if not self.title.strip():
            raise ValueError("Missing title")
        return self


async def upstream(path, headers, body=None):
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.request(
                "GET" if body is None else "POST",
                backend + path,
                headers=headers,
                json=body,
            )
        if r.status_code >= 400:
            if path == "/auth/v1/user" and r.status_code in (401, 403):
                raise HTTPException(401)
            raise HTTPException(
                r.status_code
                if r.status_code in (401, 403, 404, 409, 412, 413, 422, 429)
                else 503
            )
        return r.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(503)


rates = defaultdict(deque)


bearer = Depends(HTTPBearer(auto_error=False))


async def session(credentials=bearer):
    if not credentials or len(credentials.credentials) > 8192:
        raise HTTPException(401)
    if not key or not backend.startswith("https://"):
        raise HTTPException(503)
    headers = {"apikey": key, "Authorization": "Bearer " + credentials.credentials}
    user = await upstream("/auth/v1/user", headers)
    if not user.get("id") or user.get("is_anonymous"):
        raise HTTPException(401)
    now = monotonic()
    for uid in list(rates):
        if rates[uid][-1] <= now - 60:
            del rates[uid]
    window = rates[user["id"]]
    while window and window[0] <= now - 60:
        window.popleft()
    if len(window) >= 60:
        raise HTTPException(429)
    window.append(now)

    async def rpc(op, case=None, **payload):
        return await upstream(
            "/rest/v1/rpc/reproproof_cases",
            headers,
            {"op": op, "key_id": str(case) if case else None, "payload": payload},
        )

    return rpc


authenticated = Depends(session)


@app.get("/")
def root():
    return {
        "name": app.title,
        "version": app.version,
        "status": "running",
        "docs": app.docs_url,
        "health": "/health",
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/v1/recordings/validate")
async def validate(draft: Draft, rpc=authenticated):
    return {"valid": True, "actions": len(draft.steps)}


@app.get("/v1/cases")
async def cases(
    cursor: UUID | None = None,
    limit: int = Query(20, ge=1, le=50),
    rpc=authenticated,
):
    rows = await rpc("list", cursor=str(cursor) if cursor else None, limit=limit)
    return {
        "items": rows[:limit],
        "nextCursor": rows[limit - 1]["id"] if len(rows) > limit else None,
    }


def tagged(data, response):
    response.headers["ETag"] = f'"{data["version"]}"'
    return data


@app.post("/v1/cases", status_code=201)
async def create(draft: Draft, response: Response, rpc=authenticated):
    return tagged(await rpc("create", **draft.model_dump(exclude_none=True)), response)


@app.get("/v1/cases/{case_id}")
async def read(
    case_id: UUID,
    response: Response,
    version: int | None = Query(None, ge=1, le=2147483647),
    rpc=authenticated,
):
    return tagged(await rpc("read", case_id, version=version), response)


@app.get("/v1/cases/{case_id}/revisions")
async def history(case_id: UUID, rpc=authenticated):
    return await rpc("history", case_id)


@app.patch("/v1/cases/{case_id}")
async def edit(
    case_id: UUID,
    draft: Draft,
    response: Response,
    if_match: str | None = Header(None),
    rpc=authenticated,
):
    if if_match is None:
        raise HTTPException(428)
    if (
        not re.fullmatch(r'"[1-9][0-9]{0,9}"', if_match)
        or int(if_match[1:-1]) > 2147483647
    ):
        raise HTTPException(422)
    return tagged(
        await rpc(
            "edit",
            case_id,
            version=int(if_match[1:-1]),
            **draft.model_dump(exclude_none=True),
        ),
        response,
    )


@app.delete("/v1/cases/{case_id}", status_code=202)
async def delete(case_id: UUID, rpc=authenticated):
    return await rpc("delete", case_id)


@app.get("/v1/cleanups/{receipt}")
async def cleanup(receipt: UUID, rpc=authenticated):
    return await rpc("cleanup", receipt)
