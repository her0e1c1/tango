import { readFileSync, writeFileSync } from "node:fs";
const file = "test/integration/playwright/fixtures.ts";
const at = "      if (fixedTime) await page.clock";
const source = readFileSync(file, "utf8");
if (!source.includes(at)) throw new Error("anchor missing");
writeFileSync(file, source.replace(at, `      await page.addInitScript(() => {
        const queue = window.queueMicrotask.bind(window);
        const collect = Reflect.get(window, "gc") as (options: object) => void;
        window.queueMicrotask = (callback) => queue(() => {
          collect({ type: "minor" });
          callback();
        });
      });
` + at));
