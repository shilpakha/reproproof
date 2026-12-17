# Day 6 · Web application

Goal from the project owner • Begin Day 6 frontend work. Codex used the GPT-6 family. Exact reasoning effort and variant were unavailable.

- 092bd6c · Built Next.js routes for home, demo, registration, login and workspace. Kept the interactive sample distinct from private accounts. Used Tailwind and a local CVA button modeled on the shadcn pattern. Only interactive panels and account components need client state.
- ddded5a · The [first CI run](https://github.com/shilpakha/reproproof/actions/runs/50117059029) failed native length validation. Keyboard input alone still failed on [retry](https://github.com/shilpakha/reproproof/actions/runs/50117395502). Added a separate simulated signup test.
- 3036b5d · Login and registration share a password field label. Wait for the registration URL, assert the eight-character minimum and verify the typed value before checking native validity.

Checked npm dependencies and production compilation. Five local Chromium tests passed, including the 375px and 1366px examples, download, redirect, native validation and simulated authentication responses. Verified HTTP 200 on all five production routes. The public demo is synthetic. No real verification email, user session or private case retrieval was tested.

Next • Verify production confirmation redirects and implement the FastAPI authorization boundary. See [web setup](../docs/web.md).

[Final web checks](https://github.com/shilpakha/reproproof/actions/runs/50117745159) passed a clean npm install, production build and five Chromium checks. [Public demo](https://reproproof.vercel.app/demo) returned the expected checkout page.
