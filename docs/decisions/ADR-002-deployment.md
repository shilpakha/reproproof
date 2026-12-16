# 002 · Hosting and execution

Browser jobs can outlast a web request and need access to a developer’s local fixture. Plan Next.js on Vercel, FastAPI on Render and PostgreSQL plus Auth on Supabase. A paired local Node process polls for its jobs over HTTPS. PostgreSQL leases avoid a separate queue service.

Keep the public demo independent of runner availability using reviewed synthetic results. Show a waiting state when the runner is offline. A sleeping API can delay polling. Support a local Compose release for evaluation and document startup and reset commands. Target free tiers and check current quotas before provisioning. No deployment is implied by this decision.
