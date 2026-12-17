import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: process.env.E2E_FRONTEND_URL ?? "http://localhost:5173",
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    testIdAttribute: "data-testid",
  },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] }, testMatch: /event-management\.spec\.ts/ },
    { name: "chromium-mobile", use: { ...devices["Pixel 5"] }, testMatch: /\.mobile\.spec\.ts/ },
  ],
  webServer: [
    {
      command: "npm run dev -- --host 0.0.0.0",
      cwd: ".",
      url: "http://localhost:5173",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: "node --import tsx src/server.ts",
      cwd: "../backend",
      url: "http://localhost:3000/api/v1/health",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
