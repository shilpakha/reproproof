# Functional requirements

| ID | Priority | Behavior |
|---|---|---|
| R01 | P0 | Authenticate private users through Supabase Auth. List and open cases by owner. |
| R02 | P0 | Capture ordered clicks, approved fills, selections, checkboxes and navigation in a single approved tab with pause, resume and stop. |
| R03 | P0 | Filter before persistence, preview before sync or export and support deletion under the [privacy decision](decisions/ADR-003-privacy.md). |
| R04 | P0 | Edit timeline steps in a new revision. Require a unique target and distinct expected and observed values. |
| R05 | P0 | Generate TypeScript Playwright code with escaped literals, explicit assertion, seed and pinned runtime. |
| R06 | P0 | Reset fixture and context for each of five attempts. Show outcomes and reproduction rate. |
| R07 | P0 | Apply delta debugging to consistent failures. Preserve order, seed and assertion. Limit search to 30 candidate evaluations plus final checks. |
| R08 | P0 | Compare distinct commits using identical test hash, browser version, seed and fixture configuration. |
| R09 | P0 | Preview a portable ZIP with the files specified in the [handoff checklist](product.md). |
| R10 | P0 | Provide a public synthetic example with step comparison, attempt details and downloadable test. Label recorded results. |
| R11 | P1 | Filter case history by verdict, summarize counts, compare approved screenshots and export Markdown and JSON. |
| R12 | P1 | Run reviewed tests on a seeded fixture in GitHub Actions and publish sanitized results. |

## Quality constraints

- Enforce ownership on every private API request and database read. Refuse unpaired workers and unknown targets.
- Return a job ID before browser execution. Show queued, running, completed, cancelled or failed states. Time out each attempt after 30 seconds by default. Count timeouts as invalid.
- Deduplicate repeated submissions with a request ID. Ignore late results from expired leases. Preserve partial attempts for diagnosis.
- Support keyboard-only use of review, comparison and export. Provide text for every status and visible focus.
- A clean checkout must reproduce the documented fixture using pinned dependencies. Keep secrets outside Git and exclude raw sessions from logs.
