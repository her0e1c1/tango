// Runs one scenario file against a launched instance and records evidence. Invoked by `control.sh drive`.
// The scenario default-exports `async ({ page, expect, step, listDocuments }) => {}`.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { stripVTControlCharacters } from "node:util";
import { chromium, expect } from "@playwright/test";

const [scenarioPath] = process.argv.slice(2);
const { RUN_DIR: runDir, APP_PORT: appPort, DB_PORT: dbPort, GIT_HEAD: gitHead, GIT_STATUS: gitStatus = "" } = process.env;
if (!(scenarioPath && runDir && appPort && dbPort && gitHead)) throw new Error("run through control.sh drive");

const appUrl = `http://127.0.0.1:${appPort}`;
const name = basename(scenarioPath, ".mjs");
const startedAt = new Date();
const evidence = join(runDir, "evidence", `${name}-${startedAt.getTime()}`);
mkdirSync(evidence, { recursive: true });
writeFileSync(join(evidence, "scenario.mjs"), readFileSync(scenarioPath));
const log = (line) => {
  console.log(line);
  appendFileSync(join(evidence, "log.txt"), `${line}\n`);
};

const viewport = { width: 1280, height: 800 };
// The profile persists across drives so one anonymous account and its device-only data survive until cleanup.
const context = await chromium.launchPersistentContext(join(runDir, "profile"), {
  baseURL: appUrl,
  // PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH reuses an already installed build when the revision pinned by @playwright/test is missing.
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : { channel: "chromium" }),
  headless: process.env.HEADED !== "1",
  locale: "en-US",
  viewport,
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

const steps = [];
const capture = async (label) => {
  const stem = `${String(steps.length + 1).padStart(2, "0")}-${label.replace(/[^a-z0-9]+/gi, "-")}`;
  await page.screenshot({ path: join(evidence, `${stem}.png`) });
  writeFileSync(join(evidence, `${stem}.aria.yml`), `url: ${page.url()}\n${await page.locator("body").ariaSnapshot()}\n`);
  steps.push({ label, stem });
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
log(failure ? `FAIL ${failure.message}` : "PASS");
log(`EVIDENCE ${evidence}`);

const escapeHtml = (text) =>
  stripVTControlCharacters(String(text)).replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);
const plural = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`;
// One self-contained file a reviewer can open from a PR, pinned to the commit the drive ran against.
const writeReport = () => {
  const changed = gitStatus.split("\n").filter(Boolean);
  const state = changed.length === 0 ? "clean" : plural(changed.length, "uncommitted file");
  const result = failure ? "FAIL" : "PASS";
  const read = (file) => readFileSync(join(evidence, file));
  const stepsHtml = steps.map(({ label, stem }, index) => {
    const [urlLine, ...aria] = read(`${stem}.aria.yml`).toString().split("\n");
    return `<h3>${index + 1}. ${escapeHtml(label)}</h3><p>${escapeHtml(urlLine.replace(/^url: /, ""))}</p>
<img alt="${escapeHtml(label)}" src="data:image/png;base64,${read(`${stem}.png`).toString("base64")}">
<details><summary>ARIA snapshot</summary><pre>${escapeHtml(aria.join("\n"))}</pre></details>`;
  });
  const dirty = changed.length
    ? `<p class="warn">Uncommitted changes: this evidence matches no commit.</p><pre>${escapeHtml(gitStatus)}</pre>`
    : "";
  writeFileSync(
    join(evidence, "report.html"),
    `<!doctype html><meta charset="utf-8"><title>verify-tango ${escapeHtml(name)}: ${result}</title>
<style>body{font:14px system-ui;max-width:1300px;margin:2em auto}img{max-width:100%;border:1px solid #ccc}
pre{background:#f4f4f4;padding:1em;overflow:auto}.FAIL,.warn{color:#b00;font-weight:bold}.PASS{color:#070}</style>
<h1>verify-tango ${escapeHtml(name)}: <span class="${result}">${result}</span></h1>
${failure ? `<pre>${escapeHtml(failure.message)}</pre>` : ""}${errors.length ? `<pre>${escapeHtml(errors.join("\n"))}</pre>` : ""}
<p>Commit <code>${escapeHtml(gitHead)}</code> (${state}). Started ${startedAt.toISOString()}. Viewport ${viewport.width}x${viewport.height}.</p>
${dirty}<h2>Steps</h2>${stepsHtml.join("\n")}
<h2>Scenario</h2><pre>${escapeHtml(read("scenario.mjs"))}</pre><h2>Log</h2><pre>${escapeHtml(read("log.txt"))}</pre>\n`
  );
  writeFileSync(
    join(evidence, "summary.md"),
    `verify-tango ${name}: ${result} at ${gitHead.slice(0, 7)} (${state}), ${plural(steps.length, "step")}\n`
  );
};
let reported = true;
try {
  writeReport();
  log(`REPORT ${join(evidence, "report.html")}`);
} catch (error) {
  // Missing proof fails the run even when the scenario passed.
  reported = false;
  log(`FAIL report not written: ${error.message}`);
}
process.exitCode = failure || !reported ? 1 : 0;
