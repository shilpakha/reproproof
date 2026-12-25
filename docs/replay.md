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

## Check whether the same failure recurred

The raw outcome describes execution. The separate verdict compares the evidence with the reviewed plan. For the sample, the expected amount is ₹900 and the reported amount is ₹1,000.

| Verdict | Meaning | Example |
|---|---|---|
| match | The original failure recurred at the correct checkpoint and target. | Checkout total is ₹1,000. |
| pass | The expected total appeared. | Checkout total is ₹900. |
| different | The same assertion failed with a different amount. | A report describes ₹950 but checkout shows ₹1,000. |
| invalid | The run did not establish a comparable assertion. | Timeout, wrong target, cart stage, incomplete actions or changed expectation. |

The command saves all ten results before requiring five matches on the broken variant and five passes on the fixed variant. A nonzero exit can mean an unrelated failure or incomplete verification. Read each reason before drawing conclusions. These checks compare observed symptoms, not the underlying cause.

1. Run the current runner. Day 11 files lack measured checkpoint fields and must be regenerated.
2. Open the [test builder](https://reproproof.vercel.app/export) with the same actions and totals. The default sample works with `npm run replay`.
3. Under **Check replay report**, choose the combined `verification.json` from the run directory. Use the version 2 file, up to 64 KiB. The viewer rejects incomplete sets, repeated attempt numbers and different plans. It recomputes verdicts locally without uploading the file or trusting saved verdict labels.
4. Compare both variants. Changing a reviewed action or amount clears the previous results. The viewer checks consistency and cannot authenticate an edited file.

## Isolation and limits

Each attempt gets a new nonpersistent Chromium context. The runner checks the fixture is interactive, resets the cart, verifies the empty total and button states, then replays the reviewed steps. It permits only the local store and its static assets, blocks service workers, and closes each context even on a failed action. Operations have a five-second limit and each context has a 15-second deadline. The overall Playwright test has a 210-second limit.

This is a local runner for the approved demo store. It does not accept remote URLs or executable input. Evidence excludes case titles, sessions, screenshots, page text outside the allowed totals and raw errors. The two variants share one build. The runner does not yet compare separate commits.

## Read the five-run reliability report

Each checkout has its own score. A match means the original failure recurred. Four matches and a reset error give 4/5 (80%). The reset error counts once as invalid. The setup and reset count is a subset of invalid attempts.

Five matches mean consistent reproduction in this sample. A mix of matches and passes means intermittent reproduction. Other samples with invalid attempts are inconclusive. When all attempts are valid, a different failure deserves investigation even if the original bug never recurs. Only five passes earn **All checks passed**.

For the sample, look for 5/5 matches on broken and 0/5 matches with five passes on fixed. These small samples describe the two local checkout modes. They cannot predict the probability of failure in production.

## Minimize a checkout recording

After the build and Chromium installation above, run `npm run minimize` from `apps/web` for a seven-action sample. For your own exported plan, put `checkout.replay.json` there and run `npm run minimize:case`. Run one local runner at a time on port 3123.

The runner requires five matching failures and five passes on the fixed fixture before searching. It removes contiguous groups of actions, subdividing when no group works. It keeps order, cart reset, checkpoint, target and both amounts unchanged. Only valid plans reach Chromium. The search tries at most 30 distinct candidate plans, each on broken and, if it matches, fixed. Baseline and final checks are separate. This search cannot guarantee a global minimum.

In the sample, skipping Apply SAVE10 produces ₹1,000 even on fixed. The fixed check rejects that misleading reduction. Removing the optional coupon text field is safe here because the demo has a dedicated Apply SAVE10 button.

The runner rechecks a shorter plan five times per variant and restores the original if any recheck fails. Each run writes a new directory under `artifacts/minimize/`. Read `summary.json` for the original, result, removed one-based positions, candidate trace, fallback flag and elapsed milliseconds. The adjacent `checkout.replay.json` is reusable. To generate a separate verification report, back up any existing input, place that plan in `apps/web` and run `npm run replay:case`.

## Compare steps and export the result

Open [Compare replay steps](https://reproproof.vercel.app/compare) or follow the link in the test builder. It opens separately to preserve unsaved edits. The built-in example uses the Day 14 synthetic report. Choose **Open summary** to replace it with a local minimizer summary.json up to 64 KB. Use **Load example** to clear your local result.

Removed steps are crossed out and labelled. The percentage counts actions removed from the original. The timer covers the minimizer run. **Original restored** means a shorter sequence failed a final recheck. **Original retained** means the search found no acceptable reduction. Both export the original sequence.

Review the generated TypeScript before downloading reproduction.spec.ts. The viewer reconstructs accepted removals from the trace and checks the action order and totals. It cannot authenticate the file or repeat the browser run. Only the approved store action templates are used for export. Follow the test builder instructions to run the download against the local store.

## Prepare a Codex package

On [Compare](https://reproproof.vercel.app/compare), open **Prepare Codex package** under the generated test. The selected plan is used, including the original if minimization fell back. To attach run results, use [the test builder](https://reproproof.vercel.app/export) with matching steps and amounts and load the runner’s verification.json first. A minimizer summary alone provides no per-run evidence.

Expand each filename to review its contents. The ZIP uses a generic title and the approved checkout actions. Its verification.json contains a sanitized summary of locally reclassified attempts, or an explicit unverified status. It cannot be reimported as raw runner evidence. CODEX_TASK.md and BUG_REPORT.md include the local reset and run commands. The test requires a ReproProof checkout with the locked dependencies.

Optionally select one PNG (up to 4 MiB, 6 million pixels and 4096 pixels per side). Click opposite corners of every sensitive area. The black masks permanently cover those pixels in the exported copy. Inspect the whole image and approve it separately. You are responsible for finding private details. Remove the screenshot or reload it to start over. The original file remains on your device. Only the masked canvas is encoded for export.

Confirm the package review and download reproproof.zip. Sharing is manual. Removing an image from the page cannot remove copies already downloaded.
