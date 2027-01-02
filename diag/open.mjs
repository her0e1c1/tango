// usage: node diag/open.mjs <label> <url> [waitMs]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const [, , label, url, wait = "25000"] = process.argv;
mkdirSync("diag-out", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const t0 = Date.now();
const log = (k, m) => console.log(`[${label}] +${((Date.now() - t0) / 1000).toFixed(1)}s ${k}: ${String(m).slice(0, 1500)}`);
page.on("pageerror", (e) => log("PAGEERROR", e.stack ?? e));
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) log(`console.${m.type()}`, m.text() + " @" + m.location().url); });
page.on("requestfailed", (r) => log("REQFAILED", r.url() + " " + r.failure()?.errorText));
page.on("response", (r) => { if (r.status() >= 400) log("HTTP" + r.status(), r.url()); });
page.on("framenavigated", (f) => log("nav", f.url()));
await page.goto(url).catch((e) => log("GOTO", e));
await page.waitForTimeout(Number(wait));
for (const f of page.frames()) {
  const s = await f.evaluate(() => ({ cls: document.body.className, err: [...document.querySelectorAll("#error-message,#error-stack,.sb-nopreview,vite-error-overlay")].map((e) => (e.shadowRoot?.textContent ?? e.textContent).trim().slice(0, 1500)), text: document.body.innerText.slice(0, 600) })).catch((e) => String(e));
  log("frame " + f.url(), JSON.stringify(s));
}
await page.screenshot({ path: `diag-out/${label}.png` });
await browser.close();
