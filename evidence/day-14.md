# Day 14 · Build and test

The request was to complete the planned step removal algorithm. Codex (GPT-6, exact variant and reasoning effort unknown) reviewed the plan validator, checkout code, failure classifier and Day 13 reliability criteria. [Implementation dbefd15](https://github.com/shilpakha/reproproof/commit/dbefd15ce28c8df8fd2d0de0e6d2a34162bf6eee) adds local sample and custom-plan commands. [Run instructions](../docs/replay.md#minimize-a-checkout-recording) · [Synthetic run output](day-14-sample.json)

## What changed after reviewing the fixture

A broken-only comparison would allow the coupon action to disappear. The undiscounted price happens to equal the reported failure. The search therefore requires the fixed checkout to pass as well. The run trace captures why that matters.

| Original positions tried for removal | Broken | Fixed | Decision |
|---|---|---|---|
| 2–3, gift and express delivery | Match | Pass | Remove |
| 4–5, standard delivery and coupon text | Match | Pass | Remove |
| 6, Apply SAVE10 | Match | Match | Keep |

The synthetic Chromium run took 29.730 seconds. Seven actions became three (57.1% removed). Add headphones, Apply SAVE10 and Checkout reproduced ₹1,000 on five broken runs and produced the expected ₹900 on five fixed runs, both before and after reduction. The two modes use one local build. The search is bounded to 30 candidate evaluations and makes no claim of global minimality.

## Verification and corrections

TypeScript passed. Running the sample and browser test concurrently shared port 3123. The browser test lost its baseline as the sample server exited. Running separately passed all four tests in 23.4 seconds without changing assertions. Tests cover the misleading coupon removal, intermittent originals, invalid and unrelated outcomes, search budget and final-run instability. The runner already restores the verified original on instability. Day 15 will focus on presenting the comparison and explaining fallback.

The custom-plan command read the three-action output and kept all three steps (9.209 seconds). [Web checks](https://github.com/shilpakha/reproproof/actions/runs/51636313358) passed 36 tests in 25.8 seconds. [CodeQL](https://github.com/shilpakha/reproproof/actions/runs/51636313318) and both Vercel deployment checks succeeded. Minimization runs locally.
