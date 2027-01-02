import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4176";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: "./test/storybook",
  testMatch: "dev-server.spec.ts",
  outputDir: "test-results/storybook-dev",
  forbidOnly: Boolean(process.env.CI),
  // The first visit compiles every story and can reload while Vite bundles dependencies.
  timeout: 120_000,
  expect: { timeout: 90_000 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...(executablePath === undefined ? {} : { launchOptions: { executablePath } }),
  },
  webServer: {
    command: "npm run storybook -- --ci --host 127.0.0.1 --port 4176 --exact-port",
    url: `${baseURL}/index.json`,
    // The first start on a new checkout also builds the Docker image that generates the sample data.
    timeout: 300_000,
    // The terminal names the module that the browser could not load.
    stdout: "pipe",
  },
});
