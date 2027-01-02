import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4175";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: "./test/storybook",
  testMatch: "stories.spec.ts",
  outputDir: "test-results/storybook",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    // Match CI so dates the browser formats in its own time zone read the same on every machine.
    timezoneId: "UTC",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...(executablePath === undefined ? {} : { launchOptions: { executablePath } }),
  },
  webServer: {
    command:
      "npx --no-install vite preview --config test/storybook/vite.config.ts --configLoader native --host 127.0.0.1 --port 4175 --strictPort",
    url: `${baseURL}/iframe.html`,
  },
});
