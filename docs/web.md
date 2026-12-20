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

The dashboard checks auth.getUser in the browser before displaying an email. Its public static shell contains no private case data. FastAPI verifies the caller on every request.

## Checkout and case management

Open /store and click Add headphones, Apply SAVE10 and Checkout. The seeded defect loses the discount at checkout. Select Use fixed checkout to reset and repeat for ₹900. Reset cart keeps the selected variant. This is a synthetic store with no payment or storage.

The dashboard defaults to https://reproproof-api.onrender.com. For local development set NEXT_PUBLIC_API_URL to http://localhost:8000 before starting Next.js on port 3000. Use only a trusted API because the browser sends the signed-in user's bearer token. The first request can take a minute while Render wakes up.

To verify with two approved test accounts, confirm the email link and sign in as A. Save a sample, refresh and open the same version in two tabs. Change the expected total in one and save. Save a different edit in the other and verify the draft survives. Save as a copy or discard it explicitly. Check both versions in history. In a separate browser profile sign in as B and confirm A's cases stay private. Delete the test cases as A and verify they disappear after refresh. Cleanup runs separately. Record only anonymized results. Never commit confirmation links or tokens.

### Password recovery

From /login, select **Forgot password?** and enter the account email. The link opens a temporary Supabase session in that tab. Choose a new password, confirm it and sign in again. Request a fresh link if it expires or the tab is closed.

In Supabase Authentication → URL Configuration, set the Site URL to https://reproproof.vercel.app and allow https://reproproof.vercel.app/login and http://localhost:3000/login alongside the existing signup redirects. Keep the Reset Password template linked to `{{ .ConfirmationURL }}`. The homepage also accepts recovery links if Supabase falls back to the Site URL. Configure custom SMTP for public use because the built-in mail service restricts recipients and request rates.

For a live check, use a consenting test account, follow the newest email link and confirm sign-in with the new password. Never record the link, password or tokens in evidence.
