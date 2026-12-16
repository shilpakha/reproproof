# ReproProof · Design walkthrough

![Landing screen](home.png)

Download [index.html](index.html) with GitHub’s Download raw file button. Open the saved file or run `python -m http.server 8541 --bind 127.0.0.1 --directory docs/design` from the repository root and visit http://127.0.0.1:8541/. All examples are synthetic. The file contains its own assets and makes no API calls.

1. Choose **Explore example** to see the recorded actions. Choose **Show reduction** to see exactly which actions were removed.
2. Select **Compare fix**. Expand comparison inputs and download sample JSON.
3. Open **Cases** and try the three alternative outcomes. Each explains why verification cannot proceed.
4. Open **Extension** to simulate start, pause, resume and stop. Review loads a fixed example. **Sign in** and **Create account** are credential-free layouts.

![Reduced checkout flow](reduce.png)

The seven blocks represent editable actions. Outlined gaps preserve positions so reviewers can identify exactly what disappeared. The setup and assertion stay outside the count.

![Comparison](verify.png)

## Visual system

The [mark](mark.svg) combines the action list with a check. Use a 36px square with 8px clearance. Use system sans for prose and tabular monospace for identifiers. Headings scale from 32 to 48px, body text is 16px and metadata is 12px. Use 8px spacing increments with 10px control corners and 18px panel corners.

| Purpose | Colors | Rule |
|---|---|---|
| Canvas and text | #F6F7FB / #191B32 | Light workspace, dark assertion panel |
| Primary action | #5137CE / #FFFFFF | One forward action per decision |
| Failure | #A33227 / #FEECE8 | Include the mismatch label |
| Success | #106449 / #D8F8EB | Show outcome and count together |
| Keyboard focus | #CC7600 | 3px outline with a gap |

Below 761px, stack columns in reading order. Production screens must preserve focus after transitions, announce progress, keep tap targets at least 44px and support a keyboard-only review.

## Implementation handoff

| Screen | Data and states to implement |
|---|---|
| Auth and cases | Supabase email sign-in, loading, invalid credentials, empty list, expired session |
| Recorder | Origin approval, local pause, capture exclusion, discard and review before sync |
| Timeline | Editable steps, unique target picker, expectation, redaction and revision conflict |
| Reduction | Queue, offline, progress, cancel, candidate rejection, verified fallback |
| Comparison | Incomplete groups, different test hashes, unchanged failure and explicit export preview |

See the [data model](data-model.md) and [API contract](api.md). These screens define interaction intent. The production build still needs Next.js, FastAPI, authentication, the extension and real replay.
