import { defineConfig } from "@playwright/test";
import base from "../playwright.config";

export default defineConfig({
  ...base,
  testDir: ".",
  testMatch: process.env.npm_lifecycle_event?.startsWith("minimize") ? "reduce.spec.ts" : "local.spec.ts",
  timeout: 210000,
  webServer: {
    command: "npm start -- -p 3123",
    cwd: process.cwd(),
    url: "http://localhost:3123/store",
    reuseExistingServer: false,
  },
});
