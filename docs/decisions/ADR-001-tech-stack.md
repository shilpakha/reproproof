# 001 · Application stack

A Chromium extension and a test exporter need the same action format. Use TypeScript for the Manifest V3 extension, Next.js dashboard and Node Playwright runner. Use Tailwind and shadcn/ui for accessible review controls. FastAPI validates versioned actions with Pydantic and exposes OpenAPI for client generation. Use SQLAlchemy and Alembic for PostgreSQL persistence and schema changes.

The Python and TypeScript boundary adds drift risk. Test the same valid and invalid JSON fixtures in both runtimes. Generate test code from validated actions. Reject unsupported action types before queueing.
