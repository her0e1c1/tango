import { test } from "@playwright/test";
import { open } from "./fixtures";

test.use({ launchOptions: { args: ["--js-flags=--expose-gc"] } });
test.setTimeout(20 * 60_000);
const target = '"/scenarios/study-contracts.tsx"';
const kinds: Record<string, string> = {
  "await import(loaded module)": `(async () => { const m = await import(${target}); return typeof m.snapshot; })()`,
  "return import().then": `import(${target}).then((m) => typeof m.snapshot)`,
  "outer promise held on window": `(window.__held = (async () => { const m = await import(${target}); return typeof m.snapshot; })())`,
  "import promise held on window": `(async () => { const m = await (window.__held = import(${target})); return typeof m.snapshot; })()`,
  "await setTimeout": `(async () => { await new Promise((r) => setTimeout(r, 2)); return "ok"; })()`,
  "await rAF": `(async () => { await new Promise((r) => requestAnimationFrame(r)); return "ok"; })()`,
  "await fetch": `(async () => { await fetch("/index.html"); return "ok"; })()`,
  "await resolved": `(async () => { await Promise.resolve(); return "ok"; })()`,
  sync: `"ok"`,
};
const gcs: Record<string, string> = {
  none: "",
  "major in task": "const c = new MessageChannel(); c.port1.onmessage = () => gc(); c.port2.postMessage(0);",
  "minor in task": "const c = new MessageChannel(); c.port1.onmessage = () => gc({ type: 'minor' }); c.port2.postMessage(0);",
  "major in microtask": "queueMicrotask(() => gc());",
  "minor in microtask": "queueMicrotask(() => gc({ type: 'minor' }));",
  "major sync after call": "SYNC gc()",
  "minor sync after call": "SYNC gc({ type: 'minor' })",
  cdp: "",
};
test("probe", async ({ page, browser }) => {
  console.log("browser", browser.version());
  await open(page, "study-contracts", "session");
  const cdp = await page.context().newCDPSession(page);
  const root = await cdp.send("Runtime.evaluate", { expression: "globalThis" });
  for (const [kind, expression] of Object.entries(kinds)) {
    for (const [gcName, gcCode] of Object.entries(gcs)) {
      const counts: Record<string, number> = {};
      for (let i = 0; i < 60 && (counts.HANG ?? 0) < 3; i++) {
        const body = gcCode.startsWith("SYNC ")
          ? `const p = ${expression}; ${gcCode.slice(5)}; return p;`
          : `${gcCode} return ${expression};`;
        const call = cdp
          .send("Runtime.callFunctionOn", {
            functionDeclaration: `function () { ${body} }`,
            objectId: root.result.objectId!,
            awaitPromise: true,
            returnByValue: true,
          })
          .then(
            (r) => r.exceptionDetails?.exception?.description?.slice(0, 80) ?? String(r.result.value),
            (e: Error) => e.message.split("\n")[0]!
          );
        if (gcName === "cdp") await cdp.send("HeapProfiler.collectGarbage");
        const result = await Promise.race([call, new Promise<string>((r) => setTimeout(() => r("HANG"), 1500))]);
        counts[result] = (counts[result] ?? 0) + 1;
      }
      console.log(`RESULT | ${kind} | ${gcName} | ${JSON.stringify(counts)}`);
    }
  }
});
