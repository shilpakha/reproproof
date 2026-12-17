# Day 7 · Backend

Goal • Implement the FastAPI case workflow, identity checks, input limits, conflict detection and deployment. Codex used the GPT-6 family. Exact variant and effort were unavailable.

- 085abfb · FastAPI verifies the caller through Supabase Auth, then passes the same bearer token to a limited RPC. No migration password or service role key is deployed. Transactional checks bind ownership to auth.uid(). Supabase reports rp003 and no security advisor findings after migration.
- 87bd445 · Added browser origin and rejected-session tests. API tests use a mocked upstream. [PostgreSQL checks](https://github.com/shilpakha/reproproof/actions/runs/50119221858) exercise the public function with two simulated identities, edits, invalid actions, version conflicts and deletion.
- c941d68 · A real invalid-token check returned 403 from Supabase. Normalized authentication failures to 401 and verified the response. [API checks](https://github.com/shilpakha/reproproof/actions/runs/50119453950) passed.

Review found that the first price pattern rejected the documented ₹1,000 example. Both validators now support grouped amounts. Database checks consume the example directly. Only the checkout fixture is allowed. No test has yet used a real signed-in account for case creation. Storage purge, runner operations and frontend case syncing remain open.

Render confirmed a live free Python service in Singapore. Health, Swagger and OpenAPI returned 200. Missing and invalid tokens returned 401. Preflight from the production Vercel origin returned 200 with the expected allow-origin header.
