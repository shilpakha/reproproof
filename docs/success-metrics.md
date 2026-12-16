# Release measures

All figures are proposed targets. Freeze the fixture list and expected outcomes before benchmarking. Include failures in the results table.

| Measure | Calculation | Target |
|---|---|---|
| Consistent reproduction | Cases with five identical intended failures divided by ten seeded defects | At least 8/10 |
| Reduction | Mean of (original steps − retained steps) / original steps for every consistent case, including unchanged cases | At least 30% |
| Verified fixes | Distinct defects with comparable five-failure and five-pass groups | At least five |
| False verification | Verified outcomes among negative controls for wrong target, changed test, wrong value and incomplete run | Zero |
| Privacy | Synthetic secret markers found in stored or exported data, requests and logs | Zero |
| User validation | Survey responses and completed interviews reported separately | Aim for 25–50 and five |
| Lifecycle evidence | Workshop stages with linked artifacts and review notes | Eight of eight |

Count only editable actions. Exclude reset and assertion from both lengths. An empty original is invalid. If no cases qualify, report the reduction as unavailable. For a 10-step flow reduced to six the reduction is 40%.

For each attempt record fixture, seed, browser, Git revision, test hash, duration and outcome. A match requires the original checkpoint, target, expected and observed values. A pass reaches the expected value. Other mismatches and invalid attempts remain separate. Incomplete samples have no final rate. On the fixed build a repeat of the original mismatch means the defect persists.

Compare handoff completion and median time with Playwright Codegen using the [study protocol](research.md). Report timeouts separately. Block release on a privacy leak, false verification or failed P0 scenario. Disclose missed benchmark targets and sample limitations.
