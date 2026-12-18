# Day 8 · Build, test and review

The request was to complete the revised Day 8 in the [tracker](../docs/tracker.md). Codex used the GPT-6 family. Exact variant and reasoning effort were unavailable. No model comparison was performed.

[Implementation 0a30320](https://github.com/shilpakha/reproproof/commit/0a30320) connects the verified Supabase session to FastAPI and sends only the reviewed draft fields. Revisions use quoted If-Match values. A conflict leaves the local draft visible and offers a separate copy or explicit reload. The checkout fixture uses the same three accessible button names as the API sample.

## Review and corrections

- The Vercel API returned 503 with an invalid bearer token. Render initially returned 502. After redeploying Render, the same invalid request returned 401 and the production PATCH preflight returned 200. The dashboard defaults to Render.
- Playwright initially started before Next.js finished writing build files. Running the build and tests sequentially resolved the startup failure.
- The browser checks intercept authentication and case requests. Local PostgreSQL tests independently covered synthetic owner isolation, revisions and soft deletion. Seven API unit tests passed. The production npm audit reported zero known vulnerabilities. uv verified compatibility of 24 installed Python packages.
- Added weekly Dependabot updates, CodeQL for Python and TypeScript/JavaScript, and a private reporting guide. GitHub returned 403 for administrative checks. Secret scanning, push protection and alert settings remain unverified.

The production build and all seven local Chromium tests passed. The broken checkout returned ₹1,000 and the fixed checkout returned ₹900 after the same coupon steps. [Web checks](https://github.com/shilpakha/reproproof/actions/runs/50360502597) and [both CodeQL jobs](https://github.com/shilpakha/reproproof/actions/runs/50360502539) completed successfully. Scan execution alone does not establish zero findings. Vercel served /store and /dashboard with HTTP 200.

## Remaining validation

Supabase had zero accounts during the initial check. Follow the [two-account test](../docs/web.md) before claiming live confirmation, isolation or end-to-end persistence. Day 9 targets safe Chrome recording and timeline review.
