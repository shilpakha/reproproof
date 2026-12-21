# Day 13 · Build and test

The request was to continue to the next planned day. Codex (GPT-6, exact variant and reasoning effort unknown) reviewed the product rules and the Day 12 report validator. The task was to summarize each five-run checkout sample while preserving every attempt and the original failure criteria.

[Implementation d9d3c6f](https://github.com/shilpakha/reproproof/commit/d9d3c6f497f213b843761d62cfece0539c9f1100) uses the verdicts recomputed in the browser. Invalid attempts stay in the denominator. Setup and reset errors are a subset of invalid runs. A zero match rate alone cannot establish that the fix worked.

## Try the report

Download [the synthetic report](day-13-sample.json) using GitHub’s download button. Open the [test builder](https://reproproof.vercel.app/export), keep the default sample and select **Check replay report**. Compare both checkout modes and inspect individual amounts and durations.

| Checkout | Reported failure | Passes | Different | Invalid | Measured total |
|---|---|---|---|---|---|
| Broken | 5/5 (100%) | 0 | 0 | 0 | ₹1,000 |
| Fixed | 0/5 (0%) | 5 | 0 | 0 | ₹900 |

The first local replay launch could not find the headless shell. Selecting the installed Chrome for Testing binary via CHROMIUM_BIN completed the replay in 8.7 seconds without changing assertions. The local fixture build from Day 12 uses the same checkout and replay logic. These are two modes of one fixture, not separate releases. TypeScript and all three local summary tests passed.

Day 14 will try removing groups of steps from consistent failures while keeping the setup, order and assertion intact. Production password recovery remains unverified after the reported localhost redirect.

[Web CI](https://github.com/shilpakha/reproproof/actions/runs/50864344301) passed 32 tests in 15.6 seconds, including a modified report showing 3/5 matches, one different and one invalid result. A duplicate attempt cleared the score. [CodeQL](https://github.com/shilpakha/reproproof/actions/runs/50864344318) passed. Vercel reported success and the live export page served the new reliability explanation in its JavaScript.
