# Export and run a checkout regression test

Open [the test builder](https://reproproof.vercel.app/export) for a no-login exercise. Use the [dashboard](https://reproproof.vercel.app/dashboard) to export a saved case. The public builder keeps edits in the tab and generates the file locally.

## Try the known failure

1. Keep the sample steps **Add headphones → Apply SAVE10 → Checkout**. For a recording, [import a local timeline](recorder.md) and review the steps first.
2. Choose **Pick observed total**. Repeat those actions in the embedded store with the fixed option unchecked. Choose **Use visible checkout total**. The picker checks that the checkout stage is active and exactly one total is visible.
3. Confirm the expected amount of ₹900 and observed amount of ₹1,000. Equivalent values such as 900 and ₹900 block export. The picker is manual. It does not run your steps automatically.
4. Preview the TypeScript and download `reproduction.spec.ts`. The observed amount is context. The assertion checks the expected amount on both runs.

## Run the same file twice

Use Node 24 and the repository's locked Playwright 1.66.0. Put the downloaded file in `apps/web/tests`. From the repository root in a POSIX shell run

```sh
cd apps/web
npm ci
npx playwright install chromium
npm run build
REPRO_FIXED=0 npx playwright test reproduction.spec.ts
```

The Playwright configuration starts the local server on port 3123. The first command that runs the spec should fail with **Checkout total mismatch**, expected ₹900 and received ₹1,000. A navigation failure, missing locator or server timeout is inconclusive.

```sh
REPRO_FIXED=1 npx playwright test reproduction.spec.ts
```

The same test should pass with the discount applied. Each run starts in a fresh browser context on the empty cart. Only the fixture switch changes. This exercise demonstrates the seeded defect and its fix. It does not establish reliability across repeated runs or different commits.

Only the local demo-store checkout total is supported. The generator maps supported steps to fixed locators and rejects impossible click sequences. Keep downloaded tests containing personal case titles out of Git. Inspect downloaded code before running it.
