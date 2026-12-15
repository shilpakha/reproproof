# ReproProof

**Turn a reported browser bug into a shorter Playwright test that demonstrates the failure and verifies the fix.**

Status • Day 1 planning and desk research. The application is not implemented yet.

## Problem definition

When a tester reports an incorrect checkout total, a video can show what happened. A developer still needs to reconstruct the starting cart, isolate the relevant actions, learn the correct total and show that the fix holds. An unrelated timeout can even make a broken test look like a successful reproduction.

For solo developers and small web teams, the question is whether a reporter can specify one expected outcome and hand over a short test that reliably reaches the same incorrect result. We will measure the handoff time, the number of steps removed and how often the original mismatch recurs.

## Example acceptance scenario

In a seeded store, put a ₹1,000 item in the cart, browse reviews, apply a 10% coupon and open checkout. The reporter selects the total and enters ₹900. The app shows ₹1,000. ReproProof tries omitting the review visit, resets the store and reruns the shorter flow. Keep the change only if checkout still shows ₹1,000 at the same assertion. After the fix, run the unchanged test against the same seed and expect ₹900. A missing checkout button is an invalid run.

## Project guide

- [Features and acceptance criteria](docs/product.md)
- [Research methods and sources](docs/research.md)
- [Architecture and data boundaries](docs/architecture.md)
- [25-day plan](docs/plan.md)
- [Codex evidence](evidence/day-01.md)
- [Contributor instructions](AGENTS.md)

## Daily GitHub updates

The Daily repository activity workflow runs at 00:17 UTC each day or manually on the default branch. It groups non-merge commits by UTC date in evidence/activity, checks the past 25 days for late pushes and skips its own summaries and unchanged days. It requires Actions write access to the default branch. Disable the schedule after submission. Push work daily and supplement commit summaries with the actual Codex decisions in evidence/day-NN.md.
