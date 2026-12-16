# Day 5 · Database implementation

Request • Implement the database and check dependencies. Codex (GPT-6 family, exact variant and reasoning setting unavailable) translated the ERD into [two Alembic revisions](../db/versions), checked the circular references and exercised conflicting writes using separate sessions. Implementation commit b3bee5b.

## Results

- PostgreSQL 17.12 local integration passed. The standalone server used a private Unix socket. Two upgrades on a clean database confirmed the second did not replay the migrations.
- [GitHub Actions](https://github.com/shilpakha/reproproof/actions/runs/49865657354) independently installed the Python 3.12 lock file, ran pip check and passed the integration suite against PostgreSQL 17. Tests substitute minimal Auth and Storage fixtures.
- Tested incomplete drafts, unsafe action shapes, immutable edits, competing claims, duplicate requests, stale versions, two owners, anonymous denial, five matching failures followed by five passes, invalidation after edit and deletion with receipt preservation. Updated the stale edit test to check the PostgreSQL driver exception and exact SQLSTATE P0412.
- Applied rp001 and rp002 to a new approved Mumbai Supabase project. Verified 11 application tables with RLS, the migration stamp, private 5 MiB bucket and restricted access to runner functions. Added four covering indexes after the advisor review. Final security scan returned no findings. Performance reported 14 unused indexes before application traffic.
- Re-rendered the [ERD](../docs/design/data-model.md) including the external Auth entity. No real user records or credentials entered the tests.

## Follow-up

Implement API authorization and scoped backend privileges, real Auth and object access tests, approved target validation, worker pairing and cleanup processing. A database migration does not demonstrate end-to-end application behavior.
