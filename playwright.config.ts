import { defineConfig, devices } from "@playwright/test";
import { BASE, PORT } from "./tests/e2e/env";

/**
 * End-to-end tests: `npm run test:e2e`. They run against a dev server on port 3210 with its own test
 * database (prisma/e2e.db), simulated payments and email previews in tests/e2e/.tmp - never your real data.
 * One-time setup: `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1, // one shared test database
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: BASE, navigationTimeout: 60_000, actionTimeout: 15_000, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "npx tsx tests/e2e/start-server.ts", url: `${BASE}/`, timeout: 240_000, reuseExistingServer: false, stdout: "ignore", stderr: "pipe", env: { PORT: String(PORT) } },
});
