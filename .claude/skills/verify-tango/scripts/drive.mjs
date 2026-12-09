// Runs one scenario file against a launched instance and records evidence. Invoked by `control.sh drive`.
// The scenario default-exports `async ({ page, expect, step, listDocuments }) => {}`.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";

const [scenarioPath] = process.argv.slice(2);
const { RUN_DIR: runDir, APP_PORT: appPort, DB_PORT: dbPort } = process.env;
if (!(scenarioPath && runDir && appPort && dbPort)) throw new Error("run through control.sh drive");

const appUrl = `http://127.0.0.1:${appPort}`;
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
  baseURL: appUrl,
  // PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH reuses an already installed build when the revision pinned by @playwright/test is missing.
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : { channel: "chromium" }),
  headless: process.env.HEADED !== "1",
  locale: "en-US",
  viewport: { width: 1280, height: 800 },
});
const errors = [];
// The Auth emulator popup has its own noise, such as a missing favicon; only application pages count.
const fromApp = (page) => page?.url().startsWith(`${appUrl}/`);
context.on("console", (message) => {
  // A memory-cache fallback only warns, but every persistence observation made after it is worthless.
  const failed = message.type() === "error" || message.text().includes("Falling back to memory cache");
  if (failed && fromApp(message.page())) errors.push(`console: ${message.text()} [${message.location().url}]`);
});
context.on("weberror", (webError) => {
  if (fromApp(webError.page())) errors.push(`pageerror: ${webError.error().message}`);
});
const page = context.pages()[0] ?? (await context.newPage());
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
  const documents = [];
  let pageToken = "";
  do {
    const response = await fetch(
      `http://localhost:${dbPort}/v1/projects/demo-tango/databases/(default)/documents/${collection}?pageSize=300&pageToken=${encodeURIComponent(pageToken)}`,
      { headers: { Authorization: "Bearer owner" } }
    );
    if (!response.ok) throw new Error(`Firestore list ${collection}: ${response.status}`);
    const body = await response.json();
    documents.push(...(body.documents ?? []));
    pageToken = body.nextPageToken ?? "";
  } while (pageToken);
  log(`FIRESTORE ${collection} count=${documents.length}`);
  return documents;
};

let failure;
try {
  const scenario = await import(pathToFileURL(scenarioPath).href);
  await scenario.default({ page, expect, step, listDocuments });
} catch (error) {
  failure = error;
  await capture("failure").catch(() => log("failure capture unavailable"));
}
try {
  await context.tracing.stop({ path: join(evidence, "trace.zip") });
  // Unloading releases Firestore's persistence lease; closing the browser outright leaves the next drive without it.
  for (const open of context.pages()) await open.goto("about:blank");
  await context.close();
} catch (error) {
  failure ??= error;
}
for (const error of errors) log(error);
// Checked after shutdown so late write rejections still fail the run.
if (errors.length > 0) failure ??= new Error("unexpected browser errors");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const changedFilesAfterDrive = git("status", "--porcelain").split("\n").filter(Boolean).length;
log(`SOURCE head=${git("rev-parse", "--short", "HEAD")} changed_files=${changedFilesAfterDrive}`);
log(failure ? `FAIL ${failure.message}` : "PASS");
log(`EVIDENCE ${evidence}`);
process.exitCode = failure ? 1 : 0;
