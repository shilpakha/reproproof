# PostgreSQL design · Day 4

Supabase Auth supplies users. Application records use UUID keys and UTC timestamps. The diagram shows the planned schema for Day 5.

```mermaid
erDiagram
    USERS ||--o{ CASES : owns
    USERS ||--o{ RUNNERS : pairs
    CASES ||--|{ REVISIONS : contains
    REVISIONS ||--|{ STEPS : orders
    REVISIONS ||--|| ASSERTIONS : checks
    REVISIONS ||--o{ JOBS : requests
    RUNNERS o|--o{ JOBS : leases
    JOBS ||--o{ RUN_GROUPS : produces
    RUN_GROUPS ||--o{ ATTEMPTS : records
    REVISIONS ||--o{ ARTIFACTS : exports
    CASES {
      uuid id PK
      uuid owner_id FK
      text title
      int current_version
    }
    REVISIONS {
      uuid id PK
      uuid case_id FK
      int version
      uuid parent_id FK
      text fixture_id
      text seed
      text spec_hash
    }
    STEPS {
      uuid revision_id FK
      int position
      text action
      jsonb locator
      jsonb safe_value
    }
    ASSERTIONS {
      uuid revision_id PK
      text checkpoint
      jsonb target
      text expected
      text observed
    }
    RUNNERS {
      uuid id PK
      uuid owner_id FK
      timestamptz last_seen
    }
    JOBS {
      uuid id PK
      uuid revision_id FK
      uuid runner_id FK
      text kind
      text status
      uuid request_id
      int lease_generation
      timestamptz expires_at
    }
    RUN_GROUPS {
      uuid id PK
      uuid job_id FK
      text purpose
      text git_sha
      text browser_version
      text config_hash
      text spec_hash
    }
    ATTEMPTS {
      uuid group_id FK
      int ordinal
      text outcome
      int duration_ms
      text safe_actual
    }
    ARTIFACTS {
      uuid id PK
      uuid revision_id FK
      text private_path
      text digest
    }
```

## Integrity and access

- Create the case, first revision, steps and assertion atomically. Enforce unique case/version, revision/position and group/ordinal pairs. The assertion key also references its revision. Reject empty sequences and identical expected and observed values.
- Require the parent to belong to the same case. Save edits and accepted reductions as new immutable revisions. A shorter spec needs its own five baseline attempts before fix comparison.
- Enforce row-level security through the owning case or runner. No anonymous access to user tables. Derive identity from verified tokens. Validate runner ownership and active lease on every write. Keep public examples in separate static files.
- Index cases by owner and updated time, pending jobs by status and creation time, and child foreign keys. Deduplicate requests by revision and request ID.
- Cancel work and invalidate leases before deletion. Retain private file references until cleanup completes, then cascade-delete children. Retry failed cleanup and disclose pending local copies.
