import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4174";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: "./test/integration/playwright",
  outputDir: "test-results/playwright",
  fullyParallel: true,
  workers: 2,
  ...(process.argv.includes("--list") ? {} : { repeatEach: 6, testMatch: /conditions\.spec\.ts/ }),
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    // Match CI so dates the browser formats in its own time zone read the same on every machine.
    timezoneId: "UTC",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...(executablePath === undefined ? {} : { launchOptions: { executablePath } }),
  },
  webServer: {
    command:
      "npx --no-install vite --config test/integration/playwright/vite.config.ts --configLoader native --host 127.0.0.1 --port 4174 --strictPort",
    url: baseURL,
  },
});
