# Case API · Day 7

[Live Swagger UI](https://reproproof-api.onrender.com/docs) · [Service health](https://reproproof-api.onrender.com/health)
Use Python 3.12 and the API lock file. From the repository root, set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in the process environment using the project’s publishable client settings. Do not supply a service key or a database password. The backend passes the signed-in user's token to Supabase Auth and PostgREST. Apply Alembic through rp003 before use.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r apps/api/requirements.txt
python -m pip check
python -m unittest discover -s apps/api
python -m uvicorn main:app --app-dir apps/api --port 8000 --no-access-log
```

Open http://localhost:8000/docs for Swagger. GET /health checks process availability only. Use a valid Supabase user access token in Authorize for the [example draft](design/api.md). Validate, create and retrieve a case. Send the quoted ETag in If-Match on every edit. Retain the draft on 412, fetch the current version and review differences. DELETE hides the case and returns a pending cleanup receipt. Purging files still needs a worker.

The API restricts actions to synthetic demo-store controls. It caps JSON at 1 MiB and authenticated requests at 60 per minute per user per process. This limit resets on restart and does not govern direct Supabase requests. The RPC checks ownership and fixture inputs independently. Keep sensitive data out of titles. The current spec hash covers normalized draft actions and assertion data. Before running generated tests, version and hash the executable test as well.

The [Render blueprint](../render.yaml) proposes the free Singapore service with a publishable key supplied in the dashboard. The only browser origins enabled are the production Vercel site and localhost:3000. No Render deployment is required for local testing.
