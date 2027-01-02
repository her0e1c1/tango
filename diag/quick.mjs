import { chromium } from "@playwright/test";
const label = process.argv[2];
const browser = await chromium.launch();
const errs = [];
const open = async (url) => {
  const page = await browser.newPage(); const t0 = Date.now(); errs.length = 0; let navs = 0;
  page.on("pageerror", (e) => errs.push("pageerror " + e)); page.on("console", (m) => { if (m.type() === "error") errs.push("console " + m.text() + " @" + m.location().url); });
  page.on("response", (r) => { if (r.status() >= 400) errs.push("HTTP " + r.status() + " " + r.url()); });
  page.on("framenavigated", () => navs++);
  await page.goto(url);
  const f = page.frameLocator("#storybook-preview-iframe");
  const state = await Promise.race([
    f.locator("#storybook-docs h1, #storybook-root > *").first().waitFor({ state: "visible", timeout: 40000 }).then(() => "rendered"),
    f.locator("#error-message").waitFor({ state: "visible", timeout: 40000 }).then(() => "ERROR"),
  ]).catch((e) => "timeout " + String(e).slice(0, 200));
  const t = Date.now() - t0;
  await page.waitForTimeout(label === "docs" ? 1500 : 6000);
  const shown = await f.locator("#error-message").isVisible({ timeout: 3000 }).catch(() => "?");
  console.log(`[${label}] ${url.slice(21)} ${state} ${t}ms navs=${navs} errorShown=${shown} errors=${JSON.stringify([...new Set(errs)]).slice(0, 1500)}`);
  await page.close();
};
if (label === "docs") {
  const { entries } = await (await fetch("http://localhost:6006/index.json")).json();
  for (const e of Object.values(entries).filter((e) => e.type === "docs")) await open(`http://localhost:6006/?path=/docs/${e.id}`);
} else await open("http://localhost:6006/");
await browser.close();
