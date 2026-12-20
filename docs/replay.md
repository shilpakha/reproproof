# Replay a checkout in clean browser contexts

Use Node 24 and the Playwright version in the lockfile. From the repository root, with port 3123 free, run

```sh
cd apps/web
npm ci
npx playwright install chromium
npm run build
npm run replay
```

The command starts the local Next.js production server and checks the sample five times on the seeded broken checkout and five times on the fixed checkout. Playwright stops the server on exit. No login, database connection or extension is needed for this sample.

## Run your own checkout plan

1. Open [the test builder](https://reproproof.vercel.app/export). Optionally import a [local recording](recorder.md). Confirm your steps, expected total and observed total.
2. Choose **Download replay plan**. Put `checkout.replay.json` in `apps/web`.
3. From that directory run `npm run replay:case`. The file must be a supported JSON plan under the 8 KiB limit. The command never executes a downloaded script. For the separate TypeScript download, see [the spec guide](export.md).

## Read the results

Each run creates a new `apps/web/artifacts/replay/<run-id>/` folder. It contains a JSON row for each completed attempt and a combined `verification.json`. Inspect the individual files if interrupted. The combined file contains the canonical actions and amounts, browser version, fixture, seed, checkpoint, target and ten rows. Each row records the variant, attempt number, reset result, last phase, step number, outcome, actual total and elapsed milliseconds.

| Outcome | Meaning |
|---|---|
| pass | The checkout total equaled the expected amount. |
| mismatch | The checkout showed another recognized fixture amount. This alone does not prove the original failure matched. |
| timeout | An operation or attempt exceeded its time limit. |
| invalid | Setup, reset, action or checkpoint validation failed. |

For the sample, expect five ₹1,000 mismatches followed by five ₹900 passes. The command checks for completed attempts and a passing fixed variant. A passing command alone does not prove the broken variant reproduced the bug. Inspect the results for both variants.

## Isolation and limits

Each attempt gets a new nonpersistent Chromium context. The runner checks the fixture is interactive, resets the cart, verifies the empty total and button states, then replays the reviewed steps. It permits only the local store and its static assets, blocks service workers, and closes each context even on a failed action. Operations have a five-second limit and each context has a 15-second deadline. The overall Playwright test has a 210-second limit.

This is a local runner for the approved demo store. It does not accept remote URLs or executable input. Evidence excludes case titles, sessions, screenshots, page text outside the allowed totals and raw errors. The two variants share one build. The runner does not yet compare separate commits or classify matching failures.
