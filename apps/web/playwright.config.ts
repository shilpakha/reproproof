import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: {
    baseURL: "http://localhost:3123",
    launchOptions: { executablePath: process.env.CHROMIUM_BIN },
  },
  webServer: {
    command: "npm start -- -p 3123",
    url: "http://localhost:3123",
    reuseExistingServer: !process.env.CI,
  },
});
