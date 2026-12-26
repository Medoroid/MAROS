import { defineConfig, devices } from "@playwright/test";

/** Playwright E2E config. The production build is used (no dev-mode noise),
 *  from the same Next.js 16.4.6 tree as the delivered app. */
export default defineConfig({
  testDir: "./tests",
  // tests/unit belongs to Vitest; Playwright must only collect E2E specs.
  testIgnore: ["**/unit/**"],
  timeout: 180_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "artifacts/playwright-report", open: "never" }],
  ],
  outputDir: "artifacts/test-results",
  use: {
    baseURL: "http://127.0.0.1:3210",
    locale: "ar-EG",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, locale: "ar-EG" },
    },
  ],
  webServer: {
    // NOTE: `npm run start -- -p 3210` forwards the args incorrectly here
    // (npm drops `-p`, so Next treats `3210` as the project directory and
    // exits). Calling the binary directly is the reliable form.
    command: "npx next start -p 3210",
    url: "http://127.0.0.1:3210",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
