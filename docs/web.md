# Frontend

Use Node 24 and npm. From the repository root run the following commands.

```sh
cd apps/web
npm ci
cp .env.example .env.local
```

Supply the project URL and the **publishable** key from Supabase in .env.local. Never place service credentials in a NEXT_PUBLIC variable. Use npm run dev for development. Production tests start their own server on port 3123.

```sh
npm run build
npx playwright install chromium
npx playwright test
```

The GitHub workflow uses a dummy Supabase URL and key. Playwright intercepts login and signup responses. No email delivery is needed for CI.

## Deployment

The Vercel project uses apps/web as the root and main for production. Configure both public variables before building. The landing page and demo do not require a user. Sample JSON contains only illustrative data.

Email registration requests https://reproproof.vercel.app/dashboard as the confirmation redirect in production. Verify the Supabase Auth site URL and redirect allowlist before inviting users. Check email delivery, confirmation, login, page reload and sign-out with a consenting tester. Supabase may fall back to its configured site URL.

The dashboard checks auth.getUser in the browser before displaying an email. Its public static shell contains no private case data. The future FastAPI service must independently verify access tokens and enforce ownership on every request.
