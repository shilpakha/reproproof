# Day 15 · Build and test

The request was to continue to the next planned day. Codex (GPT-6, exact variant and reasoning effort unknown) reviewed the Day 14 minimizer trace, plan validator and Playwright generator. [Implementation 01cef19](https://github.com/shilpakha/reproproof/commit/01cef19e67d6a557ffa1a129c488b0ccfcf921d4) adds a [comparison page](https://reproproof.vercel.app/compare) and [instructions](../docs/replay.md#compare-steps-and-export-the-result).

## Decisions and review

The test builder opens the comparison in a new tab so it preserves unsaved edits. The viewer reconstructs accepted deletions by original position, checks the final order and amounts, and generates TypeScript from catalog actions. Failed rechecks restore the original. A search without a successful deletion also exports the original, with a separate explanation. Invalid input clears the previous download.

The built-in example matches the [Day 14 synthetic output](day-14-sample.json) byte for byte. Its seven actions became three in 29.73 seconds, removing four (57.1%). This is a saved example. The browser checks consistency locally and cannot authenticate a report or run the minimizer. A narrow screen uses stacked lists and scrollable code.

## Verification

The production build passed. The first CI run passed 38 of 39 tests. The error test selected both the Next.js route announcer and the visible summary error. [Correction b0e803b](https://github.com/shilpakha/reproproof/commit/b0e803b155eb51b7b4feba409b1a9ee255326f0a) requires the specific alert text. All three local comparison tests then passed in 27.3 seconds. They check the downloaded spec against the expected three-step generator output, 360-pixel layout, fallback, unchanged output, cleared downloads and inconsistent input. Production /compare returned the sample percentage and code review control.

Day 16 will focus on the Codex package and screenshot review. The earlier production password reset redirect remains unverified.

[Web CI](https://github.com/shilpakha/reproproof/actions/runs/51820308388) passed all 39 tests in 28.9 seconds. [CodeQL](https://github.com/shilpakha/reproproof/actions/runs/51820308395) and both Vercel deployments succeeded.
