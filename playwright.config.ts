import { defineConfig, devices } from "@playwright/test";

const core = 4851;
const page = 5181;

/** The screens in a browser with the real core behind them, each run with an empty folder of its own. */
export default defineConfig({
  testDir: "tests",
  testIgnore: "parts/**",
  outputDir: "dist/test-results/stories",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["list"]] : "line",
  use: { baseURL: `http://127.0.0.1:${page}`, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    // On main and at night.
    { name: "webkit", use: devices["Desktop Safari"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
  ],
  webServer: [
    {
      command: `node scripts/fresh-core.mjs ${core}`,
      port: core,
      timeout: 300_000,
      reuseExistingServer: false,
    },
    {
      command: `pnpm --filter @mugai/web build && pnpm --filter @mugai/web preview --port ${page}`,
      env: { MUGAI_CORE_PORT: String(core) },
      port: page,
      reuseExistingServer: false,
    },
  ],
});
