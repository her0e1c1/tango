import { test } from "@playwright/test";
import { callScenario, open } from "./fixtures";

test.use({ launchOptions: { args: ["--js-flags=--expose-gc"] } });
test("probe", async ({ page }) => {
  await open(page, "diagnose", "x");
  for (const collect of [false, true]) {
    const counts: Record<string, number> = {};
    for (let i = 0; i < 250; i++) {
      const result = await callScenario<string>(page, "diagnose", "busy", collect).catch(
        (error: Error) => error.message.split("\n")[0]!
      );
      counts[result] = (counts[result] ?? 0) + 1;
    }
    console.log(`RESULT | gc in the scenario's microtasks: ${collect} | ${JSON.stringify(counts)}`);
  }
});
