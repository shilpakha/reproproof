# Database operations

PostgreSQL 17, Python 3.12 and the pinned Alembic, SQLAlchemy and psycopg 3 dependencies in requirements.txt. Regenerate with the uv command in its header. No extra PostgreSQL extension is required.

## Test from the repository root

Use an isolated PostgreSQL 17 cluster with database and role creation permissions. TEST_DATABASE_URL must point to a disposable admin database. Never use a hosted project for this suite. It creates cluster roles if absent, builds a randomly named database, substitutes minimal Auth and Storage fixtures, runs upgrades twice and drops the test database after success.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r db/requirements.txt
python -m pip check
python db/tests/check.py
```

## Migration ownership

Use one deployment path per revision. Alembic uses DATABASE_URL with a direct or session PostgreSQL connection and a privileged migration role. Verify auth.users, auth.uid(), anon and authenticated exist. Run alembic current, alembic upgrade head and alembic current again. Bootstrap fixtures in tests are exclusively for disposable databases.

Supabase was initialized via its migration interface using the SQL emitted by python db/hosted.py 001 then 002, each as a single transaction. Both paths use the same SQL and public.reproproof_version. Never replay bootstrap SQL on a migrated project. Verify the current stamp before deploying. Use a new forward migration for corrections. Review backup availability before production changes.

## Integration boundary

The private rp schema is outside the default public API. Keep worker secrets, migration keys and DB URLs on the server. Authenticated users have owner-filtered reads and no direct writes. Anonymous users have no access. Use a separate least-privilege backend identity before wiring FastAPI. Never use the migration account for request handling. Verify tokens and derive actor IDs server-side. Bind SQL parameters and validate fixture permissions, field privacy, input size and action schemas before saving.

The backend must hash pairing tokens, consume codes atomically, enforce lease credentials, handle duplicate request hashes and map P0412 to HTTP 412. Use promote for edits and verified for a positive verdict. False includes inconclusive runs. begin_cleanup cancels jobs and hides a case. Confirm object removal before purging the case and updating the receipt. Remove old event metadata on a retention schedule before enabling production logging.

Storage is optional on standalone PostgreSQL. Supabase bucket reproproof-evidence is private, limited to 5 MiB JSON, ZIP and PNG. Only approved server operations should issue short-lived downloads. MIME checks alone do not validate file contents.
