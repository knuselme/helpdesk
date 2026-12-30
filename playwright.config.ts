import { defineConfig, devices } from "@playwright/test";
import { loadTestEnv } from "./e2e/test-env";

const testEnv = loadTestEnv();

export default defineConfig({
  testDir: "./e2e/tests",
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  outputDir: "./e2e/test-results",
  reporter: [["html", { outputFolder: "./e2e/playwright-report" }]],
  use: {
    baseURL: "http://localhost:5174",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      // Always start fresh so every run gets a clean test database
      command:
        "bun e2e/prepare-db.ts && bun run --cwd server --env-file=.env.test src/index.ts",
      env: testEnv,
      url: "http://localhost:3001/api/health",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "bun run --cwd client vite --port 5174 --strictPort",
      env: { VITE_API_URL: "http://localhost:3001", VITE_SENTRY_DSN: "" },
      url: "http://localhost:5174",
      reuseExistingServer: !process.env.CI,
    },
  ],
});
