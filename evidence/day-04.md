# Day 4 · Design

Request • Turn Day 3 requirements into reviewable screens, a database diagram and an API contract. Codex drafted the interaction flow, produced a self-contained design prototype and checked it in Chromium. Model family GPT-6. Exact variant and effort setting unknown.

- 38610de · [Prototype and design system](../docs/design/README.md). Use an offline HTML artifact so reviewers can inspect the journey before hosted services exist. Preserve gaps for removed actions. Pair each verdict with counts and text.
- 70da483 · [Database](../docs/design/data-model.md) and [API](../docs/design/api.md). The reduced test gets its own baseline because its hash differs from the original recording.

## Verification

The browser blocked direct file navigation in the test environment. Served the design directory over loopback HTTP instead. Playwright drove Chromium at 375 and 1350 CSS pixels. Both traversals covered registration, sign-in preview, cases, three exception states, start/pause/resume/stop, timeline, reduction, comparison and JSON download. Checked horizontal overflow, five displayed passes, synthetic export marker and browser exceptions. Reviewed landing, reduction and comparison screenshots.

These are UI checks with synthetic data. No real bug was replayed. Authentication, capture, API, migrations and hosted deployments remain pending. User validation is still open.

## Day 5

Create migrations and ownership tests for two synthetic users. Check that editing the assertion invalidates prior verdicts and that the same request cannot create two jobs.

## ERD cross-check

Codex reviewed the diagram against the API, acceptance tests and privacy decision. Added explicit revision ancestry, baseline provenance, pairing state, deduplication inputs and cleanup receipts. Corrected composite keys and documented the transaction checks needed for required children and owner isolation. The revised Mermaid source rendered locally with Mermaid 11.12.0 in Chromium. Both endpoints of all 14 relationships resolved across 11 entities including auth.users. No live schema was changed. Day 5 still needs PostgreSQL constraint, deletion, concurrent claim and two-owner policy tests.
