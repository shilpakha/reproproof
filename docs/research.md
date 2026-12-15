# Research record

## Completed • Secondary research

We reviewed public product descriptions and documentation, compared capabilities by workflow stage and walked through a hypothetical checkout failure. The comparison below records advertised capabilities. It does not measure product performance or establish feature absence.

| Source | Observed capability | Design implication |
|---|---|---|
| [Jam](https://jam.dev/) and [BugReplay listing](https://www.g2.com/products/bugreplay/reviews) | Actions and diagnostic context | Capture alone offers limited differentiation. Avoid the existing name. |
| [Repro](https://www.repro.dev/) | Recording context for coding agents | Include editable evidence and a runnable test in the handoff. |
| [Playwright Codegen](https://playwright.dev/docs/codegen) | Browser actions and assertions become code | Use this as the baseline in a comparison. |
| [Meticulous](https://www.meticulous.ai/) and [Replay QA](https://www.replay.io/) | Automated testing and failure investigation | Focus on a single reporter-defined mismatch. |

Hypothesis • Removing irrelevant steps while preserving a specific failure can shorten debugging handoffs. Product overlap supports investigating this question. Demand and time savings remain unmeasured.

## Planned • Primary research

Recruit five developers or testers who recently handled a UI bug. Obtain consent, assign participant codes and keep identifying details out of Git. Ask each person to reconstruct their last difficult report. What was missing? How did they know they had reproduced it? How much time did they spend? How did they check the fix? What data would they refuse to record?

Code anonymized notes by starting state, unclear expectation, unrelated steps, intermittent results and privacy. Count participants per theme and preserve contradictory findings. If missing setup dominates, prioritize fixture reset over further minimization. If privacy dominates, test a manual import option.

## Planned • Comparative usability test

Give participants two comparable seeded bugs. Alternate the order of Playwright Codegen and ReproProof and rotate the bug assigned to each tool. Time from receiving the report to producing a test that matches the intended failure. Stop after 15 minutes and record noncompletion separately. Compare completion counts, median time for successes, edits and user comments. Treat a small sample as exploratory.

## Planned • Technical benchmark

Use known broken and fixed versions with identical seeds. Include negative controls for a missing selector, a different wrong total and a flaky result. Save run-level outcomes, version IDs, seed, action counts, elapsed time and privacy scan results. A false verification blocks release. Use synthetic data only.
