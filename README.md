# ReproProof

**Turn a reported browser bug into a shorter Playwright test that demonstrates the failure and verifies the fix.**

[Live site](https://reproproof.vercel.app) · [Interactive demo](https://reproproof.vercel.app/demo) · [Run locally](docs/web.md)

Day 13 • [Run the sample](docs/replay.md) and [check its report](https://reproproof.vercel.app/export) to see how often the same bug recurs across five attempts per checkout. Production password recovery and two-account verification remain pending.

## Problem definition

When a tester reports an incorrect checkout total, a video can show what happened. A developer still needs to reconstruct the starting cart, isolate the relevant actions, learn the correct total and show that the fix holds. An unrelated timeout can even make a broken test look like a successful reproduction.

For solo developers and small web teams, the question is whether a reporter can specify one expected outcome and hand over a short test that reliably reaches the same incorrect result. We will measure the handoff time, the number of steps removed and how often the original mismatch recurs.

## Example acceptance scenario

In a seeded store, put a ₹1,000 item in the cart, browse reviews, apply a 10% coupon and open checkout. The reporter selects the total and enters ₹900. The app shows ₹1,000. ReproProof tries omitting the review visit, resets the store and reruns the shorter flow. Keep the change only if checkout still shows ₹1,000 at the same assertion. After the fix, run the unchanged test against the same seed and expect ₹900. A missing checkout button is an invalid run.

## Project guide
- [Day 12 failure matching and negative controls](evidence/day-12.md)
- [Day 11 local runner and evidence](evidence/day-11.md)
- [Day 10 assertion picker and export evidence](evidence/day-10.md)
- [Day 9 extension and timeline evidence](evidence/day-09.md)
- [Challenge board, roadmap, bugs and Codex evidence](docs/tracker.md)
- [Day 8 integration and verification](evidence/day-08.md)
- [Case API setup](docs/backend.md) and [Day 7 evidence](evidence/day-07.md)
- [Day 6 web evidence](evidence/day-06.md)
- [Database migrations and integration tests](db/README.md)
- [Day 5 database evidence](evidence/day-05.md)
- [Day 4 interactive prototype and screens](docs/design/README.md)
- [Day 4 design evidence](evidence/day-04.md)

- [Day 3 product requirements and document index](docs/PRD.md)
- [Day 3 Codex evidence](evidence/day-03.md)

- [Features and acceptance criteria](docs/product.md)
- [Research methods and sources](docs/research.md)
- [Architecture and data boundaries](docs/architecture.md)
- [25-day plan](docs/plan.md)
- [Day 1 • Problem and research](evidence/day-01.md)
- [Day 2 • Project identity and interview worksheet](evidence/day-02.md)
- [Contributor instructions](AGENTS.md)

## Daily GitHub updates

The Daily repository activity workflow runs at 00:17 UTC each day or manually on the default branch. It groups non-merge commits by UTC date in evidence/activity, checks the past 25 days for late pushes and skips its own summaries and unchanged days. It requires Actions write access to the default branch. Disable the schedule after submission. Push work daily and supplement commit summaries with the actual Codex decisions in evidence/day-NN.md.
