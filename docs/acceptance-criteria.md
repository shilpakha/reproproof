# Acceptance tests

These scenarios specify expected behavior. Execution is pending implementation.

| ID | Exercise | Required result |
|---|---|---|
| R01 | Sign in as A, create a case, then open its URL and API as B and signed out | Only A sees the case. Other requests reveal no private metadata. |
| R02 | Record all five supported actions, pause for a sixth and stop before another click | Exactly five ordered actions remain. Switching origins ends capture. |
| R03 | Use synthetic password and query markers, inspect storage, logs, requests and ZIP, then delete | Zero markers. No sync before review. The deleted case and managed files become inaccessible. |
| R04 | Select two matching totals, then a unique total with equal values, then correct the expectation | Block both invalid attempts. The valid edit creates a revision and invalidates prior verdicts. |
| R05 | Generate a spec with quoted input and run from a clean checkout | Input remains literal. The first failure is the specified total mismatch. |
| R06 | Run four matching failures and one pass, then replace the pass with a missing selector | First sample is intermittent at 4/5. Second is inconclusive with one invalid attempt. Neither enters reduction. |
| R07 | Remove review browsing, then remove the coupon or cause a different wrong total | Accept only sequences preserving the mismatch. Recheck five times. Fall back to the verified baseline if unstable. |
| R08 | Obtain five matching failures and five passes, then vary the hash, seed or run count | Only the complete comparable pair verifies a fix. Any changed input or missing attempt is inconclusive. |
| R09 | Inspect the preview and unpack the ZIP offline | All required files match the preview. Reset instructions and a run command are present. Unapproved images are absent. |
| R10 | Visit signed out and toggle original and reduced steps | Show recorded outcomes and let the visitor download the example without running arbitrary jobs. |
| R11 | Filter two cases with different verdicts and export the selected case | Counts match the filter. Both formats agree with the saved case and include only approved images. |
| R12 | Run CI against fixed and deliberately regressed fixtures | Fixed passes. Regression fails at the intended assertion. Logs contain no seeded secret. |

## Cross-cutting checks

Submit the same request twice and expect one job. Disconnect the runner, expire the lease and submit a late result. The stale result must never overwrite a new attempt. Cancel an incomplete run and verify that no fix verdict appears. Complete the review and export using only the keyboard.
