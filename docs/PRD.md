# ReproProof · Product requirements

Day 3 baseline for a 25-day solo release. [User validation](research/research-status.md) is ongoing.

A web tester can show an incorrect total, yet the developer still has to reconstruct the cart and identify the step that triggered it. ReproProof should produce a short, editable Playwright test that fails for that specific reason and passes after a fix. The primary outcome is a faster, correct handoff.

## First journey

1. Pair a local runner and select a seeded store. Record adding a ₹1,000 item, browsing reviews, applying a 10% coupon and opening checkout.
2. Select the total. Confirm ₹900 expected and ₹1,000 observed. Review sanitized actions before saving.
3. Run five times. On five identical failures, try removing the review visit. Keep it removed only if the shortened test reproduces the same mismatch on five fresh runs.
4. Export the test and reset instructions. Compare the unchanged shortened test on the original and corrected revisions. Show each attempt alongside the verdict.

## Scope

P0 covers the signed-in dashboard, recorder, privacy review, timeline, assertion, replay, reduction, fix comparison, Codex package and sign-in-free interactive demo. P1 adds aggregate analytics, history filters, standalone reports, screenshot comparisons and automated regression runs. Preserve evidence export even if richer reporting slips.

The first release supports one Chromium tab, one visible assertion and approved local fixtures. Defer mobile, cross-origin flows, production monitoring, automated fixes and team administration. If time runs short, cut P1 features first. Never relax failure matching.

## Implementation guide

- [Provisional users](user-personas.md) and [stories](user-stories.md)
- [Requirements](requirements.md), [acceptance tests](acceptance-criteria.md) and [release measures](success-metrics.md)
- [System design](architecture.md) and [capability details](product.md)

Deliver a public repository, Codex evidence pack and runnable release. The hosted demo should explain its recorded results and offer a downloadable example.
