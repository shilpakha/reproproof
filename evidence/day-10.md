# Day 10 · Build and test

**Request** — Select a checkout assertion, preview and download a Playwright spec, and validate it against broken and fixed fixtures.

Codex used the GPT-6 family. The exact variant and reasoning effort were unavailable. The cloud workspace could not start because of a session limit. Work continued through GitHub's repository integration and verification ran in GitHub Actions.

## Decisions and review

- [Implementation 224cf94](https://github.com/shilpakha/reproproof/commit/224cf94e1c6d05b6ae213f77ff3352a973b7c78a) shares the generator between the dashboard and [public builder](https://reproproof.vercel.app/export). The public route makes the example available without email registration.
- The manual picker accepts the unique visible total only at checkout. Empty, invalid or numerically equal amounts cannot produce a test. The known sample supplies both amounts. New imports on the public route require entering or picking them.
- The emitter uses fixed action templates, JSON-escaped titles and a local URL. The test asserts the expected amount. Using the observed defect as the expected result would reward the broken version.
- The existing cart and checkout shared the same total locator. A stage marker now distinguishes them. An earlier cart value cannot be selected as a checkout result.

## Verification

[Web checks 50625733745](https://github.com/shilpakha/reproproof/actions/runs/50625733745) built the web app, verified the recorder build and passed 10 tests in 10.4 seconds. The export test checked the preview against the downloaded file, ran the file from a temporary directory, and confirmed that its contents did not change.

| Fixture | Result | Evidence |
|---|---|---|
| Broken | Expected failure | Exit 1, checkout mismatch, ₹900 expected and ₹1,000 received |
| Fixed | Pass | Exit 0 and one passing test with REPRO_FIXED=1 |

Both Vercel deployment statuses succeeded. The test ran against the approved local fixture in CI. The two variants use a fixture switch in the same application version. Live two-account testing and repeated reliability measurements remain separate.

Next, automate fresh-context runs with explicit reset checks. See [the run guide](../docs/export.md).

[CodeQL 50625733748](https://github.com/shilpakha/reproproof/actions/runs/50625733748) completed successfully for Python and JavaScript/TypeScript. Workflow success does not establish zero alerts.
