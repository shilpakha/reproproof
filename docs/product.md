# Product requirements

The first release supports a single Chromium tab and explicitly approved local test applications with resettable fixtures. A reporter knows the correct outcome. A developer reviews the generated test and applies the fix.

| Capability | Acceptance check |
|---|---|
| Chrome Manifest V3 recorder | Start, pause, resume and stop. Capture clicks, safe field fills, selections, checkbox changes and navigation in order. Paused events never appear. |
| Editable timeline | Show browser version, route, relative time, action, locator and sanitized error category. Permit edits, removal and preview. Flag ambiguous locators before replay. |
| Expected and actual results | Select a visible element and confirm expected text or value. Record the observed value and checkpoint. Block verification if either is absent or identical. |
| Privacy controls | Restrict origins, exclude passwords and sensitive fields before persistence, strip URL queries, omit raw logs, cookies and network bodies. Mask screenshots, require preview and allow deletion of case data and artifacts. |
| Portable Playwright test | Generate readable TypeScript with role, label or test ID locators, escaped literals and an explicit assertion. Export a spec that runs with the documented seed and Playwright version. |
| Failure verification | Reset state and create a fresh browser context for each of five attempts. Compare checkpoint, target, expected and actual values. Distinguish a match, pass, different mismatch and invalid run. Show all five outcomes. |
| Reliability dashboard | Report matching failures divided by attempts. Five matches indicate consistent reproduction in this sample. Mixed passes and matches indicate intermittent behavior. Report setup errors separately. |
| Step minimization | For consistent failures, remove groups of steps with delta debugging, retaining order, setup and assertion. Reject invalid or different failures. Cap candidate evaluations at 30. Recheck the final candidate five times and fall back to the last verified sequence if needed. Display removed steps and time taken. No global minimum guarantee. |
| Codex handoff | Preview and download a ZIP with BUG_REPORT.md, reproduction.spec.ts, steps.json, environment.json, expected-result.json, verification.json, approved screenshots and CODEX_TASK.md. Include reset instructions and the exact run command. |
| Fix verification | Compare base and fixed Git SHAs with the same test hash, seed and browser version. Require five matching failures before and five passes after for a verified fix. Changed tests or missing runs are inconclusive. |
| Evidence report | Export Markdown and JSON with timelines, counts, screenshots when approved, test hash, timings, limitations and commit IDs. |
| Regression automation | Include the reviewed test in GitHub Actions against the fixed fixture. Reintroducing the defect must fail CI. Publish sanitized results only. |

## Release gate

Evaluate ten seeded bugs, including wrong totals, stale filters and lost selections. Target eight consistent reproductions, mean step reduction of 30% across consistently reproduced cases including zero reductions, five verified fixes and zero retained password canaries. Report denominators, exceptions and failures even when targets are missed.

Defer production monitoring, cross-origin journeys, arbitrary code execution, automatic fixes, mobile browsers and shared accounts.
