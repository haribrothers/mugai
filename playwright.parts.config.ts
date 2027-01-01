import { defineConfig, devices } from "@playwright/test";

/** Opens every example of the gallery in the eight themes, and in Glass. One test per part, so more workers or shards make it faster. */
export default defineConfig({
  testDir: "tests/parts",
  outputDir: "dist/test-results/parts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? "100%" : "60%",
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["list"]] : "line",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:5191",
    contextOptions: { reducedMotion: "reduce" },
  },
  webServer: {
    command: "pnpm --filter @mugai/ui build && pnpm --filter @mugai/ui preview",
    url: "http://localhost:5191",
    reuseExistingServer: false,
  },
});
