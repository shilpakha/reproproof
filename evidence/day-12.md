# Day 12 · Build and test

Request — Distinguish a recurrence of the original checkout failure from unrelated mismatches, passes and invalid attempts. Codex used the GPT-6 family. Exact variant and reasoning effort were unavailable. No effort comparison was performed. The GitHub integration handled code changes and GitHub Actions ran the tests.

[Implementation 4068b8f](https://github.com/shilpakha/reproproof/commit/4068b8fd181defc1f6e51817debf2a9a70094cf7) · [Guide](../docs/replay.md) · [Report viewer](https://reproproof.vercel.app/export)

## Review and correction

Day 11 recorded a raw mismatch even if the actual total differed from the reporter’s observation. The runner now reads the checkpoint, target and amount from a single DOM snapshot. It keeps the raw outcome and adds a verdict and reason. The local command saves evidence before requiring five matching failures and five passes. The verdict vocabulary follows the database model. There is no hosted verdict submission in this change.

The browser checks the current plan and the ten distinct attempt slots. It recalculates verdicts even if a file contains stale verdict labels. This is a consistency check. It cannot establish who created a report. Older reports missing per-attempt evidence require a new run.

## Results

[Web CI](https://github.com/shilpakha/reproproof/actions/runs/50645775247) passed all 25 tests in 15.3 seconds, including the production build workflow's browser suite. Both Vercel deployments succeeded. [CodeQL](https://github.com/shilpakha/reproproof/actions/runs/50645775244) completed successfully.

| Local variant | Expected | Reported | Measured | Verdict | Attempt times in ms |
|---|---|---|---|---|---|
| Broken | ₹900 | ₹1,000 | ₹1,000 | 5 matches | 315, 317, 301, 314, 300 |
| Fixed | ₹900 | ₹1,000 | ₹900 | 5 passes | 337, 330, 332, 334, 333 |

A separate real browser run changed the reported amount to ₹950. The checkout still produced ₹1,000. The matcher correctly returned **different**. Negative controls also covered a wrong checkpoint, wrong target, changed expectation, missing or malformed amount, failed reset, partial sequence, action failure, timeout and inconsistent status. The UI test modified two rows, verified the recomputed labels, then duplicated an attempt and verified rejection.

These are two modes in one local fixture. They do not establish a fix across separate Git commits. Day 13 will summarize reliability while keeping invalid attempts visible.

## Follow-up · Password recovery

Build and test. The user asked to add forgot password. Codex (GPT-6, exact variant and effort unknown) reviewed the sign-in form and Supabase callback behavior. [Implementation 11ef85c](https://github.com/shilpakha/reproproof/commit/11ef85cae9a49200c11f97ff86e83509626ae8cf) keeps recovery credentials in a temporary client so the update uses the account verified by the email link. Both /login and the homepage handle the callback.

The first completed local Chromium run passed three of four checks. The request test saw an empty status after submission. To address a possible early submission, the reset request now waits for hydration and the forms use POST as a fallback to keep input out of URLs. The original assertions remain unchanged.

[Web CI](https://github.com/shilpakha/reproproof/actions/runs/50647060660) passed 29 checks in 19.9 seconds and CodeQL passed. Vercel returned HTTP 200 with the expected controls on /login and /forgot-password. The local request check still failed on a slower run. Both pages have an Email input, so the test could fill the login form during navigation. Added explicit URL and heading assertions before entering the address.

The four recovery tests use synthetic Auth responses for throttling, requests, mismatched passwords, successful updates on both callback routes and unusable links. Next step is a consenting mailbox check of the deployed Supabase redirect, delivery and subsequent login. No real email was sent or password changed.

After adding the navigation checks, all four recovery tests passed locally in Chromium (1.2 minutes).
