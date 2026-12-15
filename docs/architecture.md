# Technical design

Chrome extension → FastAPI on loopback → PostgreSQL ← FastAPI ← Next.js dashboard

A separate Node worker runs Playwright against the local fixture. FastAPI validates the steps with Pydantic and queues a job. The worker accepts a constrained list of actions and approved target IDs. It never executes uploaded scripts. The TypeScript exporter uses the same action definitions.

- Next.js App Router with TypeScript renders the case list, editable timeline, assertion picker, minimization progress, comparison and export review.
- FastAPI exposes POST /cases, PATCH and DELETE /cases/{id}, POST /cases/{id}/runs, GET /runs/{id}, POST /cases/{id}/minimize and POST /cases/{id}/export. Return job IDs for long tasks. Restrict clients to the paired extension and dashboard with a local token and exact origin checks.
- PostgreSQL stores cases, ordered steps, assertions, run groups, attempts and artifact references. Record immutable revisions, fixture IDs and test hashes. Cascade deletion and clean associated files. Use SQLAlchemy and Alembic for migrations.
- Default to local PostgreSQL for privacy. Supabase can host the same PostgreSQL schema as an opt-in alternative. Keep database credentials on the backend. Disclose remote storage before enabling it. Keep screenshots local.
- Use Docker Compose for the dashboard, API, database, worker and seeded demo. Package the extension separately. The release must document setup, browser installation, fixture reset and cleanup.
