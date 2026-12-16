# Technical design
The [stack](decisions/ADR-001-tech-stack.md), [deployment](decisions/ADR-002-deployment.md) and [privacy](decisions/ADR-003-privacy.md) decisions describe the planned system.

1. The extension filters events locally. The user reviews the draft before syncing to FastAPI on Render.
2. The Next.js dashboard on Vercel uses Supabase Auth. FastAPI verifies the user and stores approved case revisions in Supabase PostgreSQL.
3. A paired local Node runner claims jobs over HTTPS, resets a registered fixture and runs Playwright in a fresh context. It accepts only validated actions on approved targets.
4. The dashboard reads sanitized outcomes. The public demo uses recorded synthetic runs.
A separate Node worker runs Playwright against the local fixture. FastAPI validates the steps with Pydantic and queues a job. The worker accepts a constrained list of actions and approved target IDs. It never executes uploaded scripts. The TypeScript exporter uses the same action definitions.

- Next.js App Router with TypeScript renders the case list, editable timeline, assertion picker, minimization progress, comparison and export review.
- FastAPI exposes POST /cases, PATCH and DELETE /cases/{id}, POST /cases/{id}/runs, GET /runs/{id}, POST /cases/{id}/minimize and POST /cases/{id}/export. Return job IDs for long tasks. Restrict clients to the paired extension and dashboard with scoped credentials and exact origin checks.
- PostgreSQL stores cases, ordered steps, assertions, run groups, attempts and artifact references. Record immutable revisions, fixture IDs and test hashes. Cascade deletion and clean associated files. Use SQLAlchemy and Alembic for migrations.
- For offline evaluation use a local PostgreSQL fixture and synthetic demo identity. Disable that identity in hosted builds.
- Use Docker Compose for the dashboard, API, database, worker and seeded demo. Package the extension separately. The release must document setup, browser installation, fixture reset and cleanup.
