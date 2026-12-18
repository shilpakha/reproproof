# Record a local checkout

Use Node 24 and a fresh Chromium profile. From the repository root run

```sh
cd apps/web
npm ci
npm run recorder
npm run dev
```

1. Open chrome://extensions, enable Developer mode and choose **Load unpacked**. Select `apps/web/recorder/unpacked`.
2. Open http://localhost:3000/store directly in one tab. Refresh if you installed the extension with the tab already open. The recorder also accepts localhost port 3123 for tests. The hosted store and all other sites are excluded.
3. Reset the cart before starting. Click **Start recording**, **Add headphones**, **Apply SAVE10**, **Checkout**, then **Stop**. Use pause and resume to omit actions. Optional settings support SAVE10, gift wrap, standard or express delivery and two same-page destinations. The fixed checkout switch and reset are fixture controls outside the recording.
4. Choose **Download timeline** before closing the tab or starting another recording. This writes a local JSON file. Delete the file when finished.
5. Sign in to the [dashboard](https://reproproof.vercel.app/dashboard). Finish any existing edits first. **Import local recording** starts a new draft. Change actions, remove noise and inspect **Preview case steps**. Confirm the title and both totals. The sample totals are defaults, not measurements. **Save case** submits the reviewed actions and assertion using the current account.

## Boundaries

Only the approved local fixture is supported. Each tab holds its own in-memory buffer of up to 200 actions. Reloading clears it. Chrome major version and relative times stay in the file and preview. Only predefined action codes are accepted. The recorder reads no passwords, cookies, request bodies or console messages. Arbitrary coupon text is excluded. Do not record real customer data.

The event list is a draft. Editing it can change what it reproduces. Replay and automatic assertion checks are separate milestones.

## Verify the extension

From apps/web, install Playwright's browser with `npx playwright install chromium`, then run `npm run build` and `npx playwright test`. The extension test uses Chrome for Testing with a disposable profile. Browser controls run against the local store. Supabase and FastAPI traffic in this test uses synthetic responses. The test checks that a password field containing even the allowed coupon code does not add an event.
