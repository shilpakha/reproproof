# Day 11 · Build and test

**Request** — Run a reviewed checkout repeatedly in fresh browser contexts, verify resets, handle timeouts and capture evidence. Codex used the GPT-6 family. The exact variant and reasoning setting were unavailable.

The cloud executor was unavailable, so code review and commits used the GitHub integration. Browser checks used the repository's GitHub Actions environment. See the [local run guide](../docs/replay.md).

## Decisions

[Implementation 2f58d82](https://github.com/shilpakha/reproproof/commit/2f58d82d985018d99b6dd76069237d4960be8e7f) adds a versioned JSON plan and Playwright runner. The plan shares the recorder action catalog and the generator's order validation. This avoids running uploaded source code. No case title, credentials or raw browser logs enter the report.

Each attempt creates a new context, waits for a ready store, resets the selected variant, checks the total and button states, and records the checkpoint result. Each context closes in a finally block. JSON rows are saved individually before producing the combined report.

## Correction

[The first run](https://github.com/shilpakha/reproproof/actions/runs/50645020945) completed all ten sample attempts but the forced timeout test hung until the 30-second test limit. The initial timer could close the context while Playwright was creating a page. [Correction 0ab5b40](https://github.com/shilpakha/reproproof/commit/0ab5b405682a52808a715faf433494cdf77d2cae) deducts setup time from the budget and cancels only after the page exists. The test kept its one-millisecond budget and the original assertions.

## Verification

[Web CI](https://github.com/shilpakha/reproproof/actions/runs/50645244107) passed 13 tests in 14.7 seconds. The runner test downloaded the plan from the public builder route on the local server. It verified reset and context disposal, preserved a separate nonempty cart and compared saved JSON with the in-memory rows. Another test forced a timeout and replayed optional checkout controls in a replacement context. The expected amount was ₹900 throughout.

| Variant | Attempt | Result | Actual | Elapsed ms |
|---|---:|---|---:|---:|
| broken | 1 | mismatch | ₹1,000 | 306 |
| broken | 2 | mismatch | ₹1,000 | 298 |
| broken | 3 | mismatch | ₹1,000 | 315 |
| broken | 4 | mismatch | ₹1,000 | 283 |
| broken | 5 | mismatch | ₹1,000 | 317 |
| fixed | 1 | pass | ₹900 | 315 |
| fixed | 2 | pass | ₹900 | 318 |
| fixed | 3 | pass | ₹900 | 315 |
| fixed | 4 | pass | ₹900 | 315 |
| fixed | 5 | pass | ₹900 | 319 |

[CodeQL](https://github.com/shilpakha/reproproof/actions/runs/50645244114) completed successfully and both Vercel deployments reported success. CI exercised the runner directly. The standalone npm wrappers were not separately executed. This is a same-build fixture exercise with no live account or database requirement.

Next, distinguish matching and unrelated failures using negative controls before calculating reliability.
