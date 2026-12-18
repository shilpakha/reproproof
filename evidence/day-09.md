# Day 9 · Build and test

Request • Build the local recorder, privacy filters, timeline editor and case handoff. Codex used the GPT-6 family. Exact variant and reasoning effort were unavailable.

[Implementation a10d22a](https://github.com/shilpakha/reproproof/commit/a10d22a) · [Run locally](../docs/recorder.md)

The extension exports a small local JSON file so it never needs dashboard credentials. Its manifest scopes the script to localhost store paths. Runtime checks restrict the exact route, ports and fixture. A fixed action catalog prevents raw page strings from becoming recorded steps. The editor rebuilds steps from that catalog and removes browser and timing fields before submission.

## Corrections and evidence

The system Chromium test could not locate the toolbar. We selected Playwright's full Chrome for Testing executable and allowed for streamed fixture markup. The first delivery selection test dispatched synthetic changes. We kept the trusted event requirement and used keyboard input instead. An overlapping test server also stopped mid-run, so the full suite ran separately.

The recorder test loaded the unpacked extension in a disposable browser profile. Seven events survived capture. Paused input, arbitrary text, a password field containing SAVE10, URL query data and changes after stop were excluded. The dashboard rejected an unknown action, removed one navigation step, edited delivery and submitted six reviewed steps. Authentication and case responses were mocked. No real customer data was used.

The extension supports one local fixture per tab. Navigation covers cart and checkout anchors only. Reload clears memory. Sample totals need manual confirmation. Live email confirmation and cross-account persistence remain open. Day 10 targets assertion selection and executable Playwright output.

## Verification

Production build, TypeScript check, eight local browser tests and seven API unit tests passed. [Web CI](https://github.com/shilpakha/reproproof/actions/runs/50362801758) verified the compiled extension matches its source. [CodeQL](https://github.com/shilpakha/reproproof/actions/runs/50362801822) ran for Python and JavaScript/TypeScript. Both Vercel deployment statuses succeeded and the public store served the new optional checkout controls.
