# FastAPI contract · v1 implementation status

Day 7 implements validation, cases, revision history and cleanup status. The run, reduction, comparison, export and runner routes below remain planned. Read older actions with the version parameter. Titles belong to the case and always show its latest title. An edit without If-Match returns 428. A stale version returns 412. Fetch the latest version, review changes and resubmit with its quoted ETag.

All paths below start with /v1. Authenticate users with Supabase bearer tokens. Derive ownership on the server. Runner routes require a paired, scoped credential. Serve the public demo from static synthetic data. Accept only registered fixture IDs and typed actions. Reject submitted scripts and arbitrary target URLs.

| Method and path | Input | Success |
|---|---|---|
| POST /recordings/validate | Reviewed draft | 200 validation result without saving |
| GET /cases/{id}/revisions | Owner token | 200 revision history |
| GET /cases | cursor, limit 1–50 | 200 items and next cursor |
| POST /cases | Reviewed draft below | 201 caseId, revisionId, version |
| GET /cases/{id} | Optional version | 200 case and ordered revision |
| PATCH /cases/{id} | Full draft and If-Match version | 200 new revision, previous verdict cleared |
| DELETE /cases/{id} | Case ID | 202 cleanup job ID |
| GET /cleanups/{id} | Owner token | 200 cleanup status, including after case removal |
| POST /cases/{id}/runs | revisionId, base or fixed purpose, gitSha | 202 jobId |
| POST /cases/{id}/minimize | revisionId, successful baseline groupId | 202 jobId |
| GET /runs/{jobId} | Owner token | 200 status, progress, groups, attempts, verdict |
| POST /runs/{jobId}/cancel | Owner token | 202 cancellation |
| GET /cases/{id}/compare | baseGroupId, fixedGroupId | 200 verdict and reasons |
| POST /cases/{id}/export | revisionId, groupIds, approved artifact IDs, preview flag | 200 manifest for preview or reviewed ZIP |
| POST /runners/pair | Owner and allowed fixture IDs | 201 single-use short-lived code |
| POST /runners/redeem | Pairing code | 200 runner ID and scoped credential |
| POST /runners/claim | Runner token and supported fixture IDs | 200 job, lease generation and expiry or 204 idle |
| POST /runners/jobs/{id}/heartbeat | Lease generation | 200 renewed expiry |
| POST /runners/jobs/{id}/attempts | Generation, group, ordinal, duration, sanitized observation, resolved target and checkpoint | 201 classified attempt or 200 identical retry |

## Example reviewed draft

```json
{
  "title": "Coupon ignored at checkout",
  "fixtureId": "demo-store",
  "seed": "cart-01",
  "steps": [
    {"action":"click","locator":{"role":"button","name":"Add headphones"}},
    {"action":"click","locator":{"role":"button","name":"Apply SAVE10"}},
    {"action":"click","locator":{"role":"button","name":"Checkout"}}
  ],
  "assertion": {"checkpoint":"checkout","target":{"testId":"total"},"expected":"₹900","observed":"₹1,000"}
}
```

## State and errors

Require an Idempotency-Key UUID for job creation. Same key and payload return the same job. A different payload conflicts. Jobs move from queued to running and then completed, failed or cancelled. A queued job with no paired worker online displays waiting. Reject expired generations and late writes. Timeouts become invalid attempts.

Classify the observed target and value on the server. Five matching failures permit reduction. Compare the same revision, spec hash, seed, config and browser across distinct Git commits. Require five matches before and five passes after. A changed input returns an inconclusive verdict with reasons. See [release measures](../success-metrics.md).

Return JSON with code, message and requestId. Use 401 for missing credentials, 404 for inaccessible cases, 409 for state conflicts, 412 for stale versions and 422 for invalid drafts. Omit submitted data from error text.

## ERD alignment

The [database contract](data-model.md) scopes job keys to a revision. The server derives each candidate group from a validated ordered subset of step positions and records the observed Git SHA, test hash, browser version and configuration. Each attempt belongs to a group for one lease generation. The runner sends observations, and the server classifies them.

A reduction job returns the selected child revision and fresh baseline job ID when a shorter candidate exists. The server promotes it only after five matching failures and a current-version check. On concurrent edits, leave the newer revision active. Compare the promoted baseline with a fixed run on that same revision. Reject candidate groups for comparison.

Deletion returns a cleanup receipt. Query /cleanups/{id} with its owner token. The receipt survives the case purge and carries no recorded actions.
