# PostgreSQL design · Day 4

Supabase Auth supplies users. Application records use UUID keys and UTC timestamps. USERS represents auth.users. The diagram shows proposed keys and relationships. All application tables also carry created_at.

```mermaid
erDiagram
    USERS {
      uuid id PK
    }
    USERS o|--o{ SECURITY_EVENTS : generates
    SECURITY_EVENTS {
      uuid id PK
      uuid user_id FK
      uuid request_id
      text event_type
      text severity
      text resource_type
      text reason_code
    }
    USERS ||--o{ CASES : owns
    USERS ||--o{ RUNNERS : pairs
    CASES ||--|{ REVISIONS : contains
    REVISIONS o|--o{ REVISIONS : precedes
    REVISIONS o|--o{ REVISIONS : merges
    REVISIONS ||--|{ STEPS : orders
    REVISIONS ||--|| ASSERTIONS : checks
    REVISIONS ||--o{ JOBS : requests
    RUNNERS o|--o{ JOBS : leases
    RUN_GROUPS o|--o{ JOBS : seeds
    JOBS ||--o{ RUN_GROUPS : produces
    RUN_GROUPS ||--o{ ATTEMPTS : records
    REVISIONS ||--o{ ARTIFACTS : exports
    USERS ||--o{ CLEANUPS : tracks
    CASES o|--o| CLEANUPS : schedules
    CLEANUPS {
      uuid id PK
      uuid owner_id FK
      uuid case_id FK, UK
      text status
    }
    CASES {
      uuid id PK
      uuid owner_id FK
      text title
      int current_version FK
      timestamptz updated_at
      timestamptz deleted_at
    }
    REVISIONS {
      uuid id PK
      uuid case_id FK
      int version
      uuid parent_id FK "optional"
      uuid merged_from_id FK
      text revision_type
      text change_summary
      text fixture_id
      text capture_browser_version
      text seed
      text spec_hash
    }
    STEPS {
      uuid revision_id PK, FK
      int position PK
      int elapsed_ms
      text safe_route
      text error_category
      text action
      jsonb locator
      text safe_value
    }
    ASSERTIONS {
      uuid revision_id PK, FK
      text checkpoint
      jsonb target
      text expected
      text observed
    }
    RUNNERS {
      uuid id PK
      uuid owner_id FK
      jsonb allowed_fixtures
      text pairing_digest UK
      timestamptz pairing_expires_at
      text credential_digest UK
      timestamptz revoked_at
      timestamptz last_seen
    }
    JOBS {
      uuid id PK
      uuid revision_id FK
      uuid runner_id FK "optional until claimed"
      uuid baseline_group_id FK "required for reduction"
      text requested_sha
      text requested_purpose
      text payload_hash
      text kind
      text status
      uuid request_id
      int lease_generation
      timestamptz expires_at
    }
    RUN_GROUPS {
      uuid id PK
      uuid job_id FK
      int lease_generation
      int candidate_number
      smallint_array retained_positions
      text purpose
      text git_sha
      text browser_version
      text config_hash
      text spec_hash
    }
    ATTEMPTS {
      uuid group_id PK, FK
      int ordinal PK
      text checkpoint
      jsonb resolved_target
      text outcome
      int duration_ms
      text safe_actual
    }
    ARTIFACTS {
      uuid id PK
      uuid revision_id FK
      text private_path UK
      text digest
    }
```

## Integrity rules for the migration

- Insert the case, revision, one assertion and at least one step in one transaction. Use unique (case_id, version) and a deferred foreign key from (cases.id, current_version) to (revisions.case_id, version). Enforce minimum child counts at commit with deferred constraint triggers. A foreign key alone cannot require a child.
- Enforce unique (case_id, id) on revisions. Reference it from (case_id, parent_id). Require an earlier parent version for every revision after version one. Lock the case and check If-Match before advancing current_version. Preserve previous revisions and results.
- Number positions from one, reject empty sequences and require nonblank, distinct expected and observed values. Treat step and attempt key pairs as composite primary keys. Retain only reviewed capture metadata. Store a sanitized browser version on the revision in addition to the execution version on each group.
- Require unique (revision_id, request_id). Hash the normalized job payload including kind, SHA, purpose and baseline ID. Return the original job on an identical retry and conflict on different content. Store pending input before a runner claims it.
- Only reduction jobs reference a baseline group. Check that the source is a completed base run on the same revision with five matching failures. Use the source SHA. Record at most 30 candidate groups with ordered subsets of original positions. Candidate outcomes never qualify as fix evidence. Materialize the chosen subset as a child revision and run a new five-attempt base job against it. Keep the original active until the new baseline succeeds. If it fails, retain the original.
- Allow ordinals 1–5. Compare two completed groups from distinct base and fixed jobs on the same revision. Require distinct Git SHAs and equal spec hash, browser version, seed and config hash. Match the checkpoint and resolved target before classifying the actual value. Incomplete, stale or incompatible groups cannot verify a fix.

## Access and lifecycle

- A pending runner has an expiring, single-use pairing digest. Atomically consume it on redemption and store only the credential digest. Deny expired, revoked or unpaired workers. Keep digests inaccessible to browser clients.
- Claim a queued job atomically for an owner-matched runner with the fixture on its allowlist. Increment the generation on reassignment. Check runner, generation, expiry and active status on every write. Never mix attempts across generations. Identical retries return the saved attempt. Conflicting retries fail.
- Enable row-level security on every application table. Resolve ownership through the case or directly on runners and cleanups. For privileged server writes enforce the same ownership checks within the transaction. Deny anonymous access. Index cases by (owner_id, updated_at), runners by owner, queued jobs by creation time and foreign keys without a leading index.
- On deletion, mark the case deleted, hide it, invalidate leases and enqueue one owner-matched cleanup. Retry private file removal before cascading case data. Set cleanup.case_id to null on purge so its owner can still check completion. Retain the cleanup receipt for a bounded period. Track offline local removal separately. Previously downloaded copies remain outside the service.
