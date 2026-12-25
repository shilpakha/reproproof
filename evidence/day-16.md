# Day 16 · Build and test

The request was to continue to the next planned day. Codex (GPT-6, exact variant and reasoning effort unknown) reviewed R09, the product checklist, ADR-003, the action catalog, verification importer and test generator. [Implementation f78384a](https://github.com/shilpakha/reproproof/commit/f78384a02c021ab3176f927021668d64d674a32a) · [Instructions](../docs/replay.md#prepare-a-codex-package)

## Design and review

Both the test builder and the comparison page use the selected plan. A fallback therefore exports the original. The preview and ZIP share one set of text files. The package uses a generic case title, canonical actions and amounts, fixed commands and a local fixture. An imported verification file can contain extra data or fabricated verdicts. The export rebuilds a small summary from approved fields after local classification. A reduction summary alone leaves verification explicitly unverified.

One optional PNG remains in memory. The reviewer covers private areas with opaque rectangles, checks the masked preview and approves that image separately. Editing a mask clears both approvals. Only freshly encoded canvas pixels enter the archive under a fixed filename. The reviewer must catch private details manually. No raw screenshot or ZIP is committed.

## Checks and corrections

The default npm cache was unavailable. A temporary writable cache allowed installation of pinned fflate 0.8.4. The production dependency audit reported zero known vulnerabilities. The production build and TypeScript check passed.

Two focused Chromium tests passed locally in 15.5 seconds. They opened actual downloads, compared the spec against the generator, rejected a false verdict and an extra synthetic marker, checked review reset after clearing the report, verified a seven-file archive with no image and an eight-file archive with a black, opaque masked pixel, and rejected a disguised non-PNG. The test image came from the local app header.

Day 17 will cover before-and-after reporting. A package is a handoff for the local fixture. It cannot establish that two separate commits were tested.

[Web CI](https://github.com/shilpakha/reproproof/actions/runs/51821003592) passed 41 tests in 27.4 seconds. [CodeQL](https://github.com/shilpakha/reproproof/actions/runs/51821003598) and both Vercel deployments passed. Production /compare and /export returned HTTP 200 and the package controls.
