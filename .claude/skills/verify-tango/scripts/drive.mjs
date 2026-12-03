// Runs one scenario file against a launched instance and records evidence.
// Usage: node drive.mjs <run-id> <scenario.mjs>
// The scenario default-exports `async ({ page, expect, step, listDocuments }) => {}`.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";

const [runId, scenarioPath] = process.argv.slice(2);
if (!(runId && scenarioPath)) throw new Error("usage: node drive.mjs <run-id> <scenario.mjs>");

const runDir = join(process.env.TANGO_VERIFY_HOME ?? join(homedir(), ".cache/tango-verify"), runId);
const run = Object.fromEntries(
  readFileSync(join(runDir, "run.env"), "utf8")
    .trim()
    .split("\n")
    .map((line) => line.replaceAll("'", "").split("="))
);
const name = basename(scenarioPath, ".mjs");
const evidence = join(runDir, "evidence", `${name}-${Date.now()}`);
mkdirSync(evidence, { recursive: true });
writeFileSync(join(evidence, "scenario.mjs"), readFileSync(scenarioPath));
const log = (line) => {
  console.log(line);
  appendFileSync(join(evidence, "log.txt"), `${line}\n`);
};

// The profile persists across drives so one anonymous account and its device-only data survive until cleanup.
const context = await chromium.launchPersistentContext(join(runDir, "profile"), {
  baseURL: `http://127.0.0.1:${run.app_port}`,
  // CHROMIUM_PATH reuses an already installed build when the revision pinned by @playwright/test is missing.
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chromium" }),
  headless: process.env.HEADED !== "1",
  locale: "en-US",
  viewport: { width: 1280, height: 800 },
});
const errors = [];
const watch = (page) => {
  // The Auth emulator popup has its own noise, such as a missing favicon; only application pages count.
  const fromApp = () => page.url().startsWith(`http://127.0.0.1:${run.app_port}/`);
  page.on("console", (message) => {
    // A memory-cache fallback only warns, but every persistence observation made after it is worthless.
    const failed = message.type() === "error" || message.text().includes("Falling back to memory cache");
    if (failed && fromApp()) errors.push(`console: ${message.text()} [${message.location().url}]`);
  });
  page.on("pageerror", (error) => {
    if (fromApp()) errors.push(`pageerror: ${error.message}`);
  });
};
context.on("page", watch);
const page = context.pages()[0] ?? (await context.newPage());
watch(page);
await context.tracing.start({ screenshots: true, snapshots: true });

let count = 0;
const capture = async (label) => {
  const stem = join(evidence, `${String(++count).padStart(2, "0")}-${label.replace(/[^a-z0-9]+/gi, "-")}`);
  await page.screenshot({ path: `${stem}.png` });
  writeFileSync(`${stem}.aria.yml`, `url: ${page.url()}\n${await page.locator("body").ariaSnapshot()}\n`);
};
const step = async (label, action) => {
  log(`STEP ${label}`);
  const result = await action();
  await capture(label);
  return result;
};
// Read-only view of the emulator; the owner token bypasses Rules so absent documents are really absent.
const listDocuments = async (collection) => {
  const response = await fetch(
    `http://localhost:${run.db_port}/v1/projects/demo-tango/databases/(default)/documents/${collection}?pageSize=300`,
    { headers: { Authorization: "Bearer owner" } }
  );
  if (!response.ok) throw new Error(`Firestore list ${collection}: ${response.status}`);
  const documents = (await response.json()).documents ?? [];
  log(`FIRESTORE ${collection} count=${documents.length}`);
  return documents;
};

let failure;
try {
  const scenario = await import(pathToFileURL(resolve(scenarioPath)).href);
  await scenario.default({ page, expect, step, listDocuments });
  expect(errors, "unexpected browser errors").toEqual([]);
} catch (error) {
  failure = error;
  await capture("failure").catch(() => log("failure capture unavailable"));
}
await context.tracing.stop({ path: join(evidence, "trace.zip") });
// Unloading releases Firestore's persistence lease; closing the browser outright leaves the next drive without it.
for (const open of context.pages()) await open.goto("about:blank");
await context.close();
for (const error of errors) log(error);
log(failure ? `FAIL ${failure.message}` : "PASS");
log(`EVIDENCE ${evidence}`);
process.exitCode = failure ? 1 : 0;
