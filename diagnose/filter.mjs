import { createInterface } from "node:readline";
const sent = new Map(), recent = new Map();
let errors = 0;
for await (const line of createInterface({ input: process.stdin })) {
  const at = line.indexOf("{");
  if (!/pw:protocol/.test(line)) { if (/passed|failed|›.*›/.test(line) && !/^\[\d+\/\d+\]/.test(line) && !/\x1b\[1A/.test(line)) console.log(line.slice(0, 250)); continue; }
  if (at < 0) continue;
  let m; try { m = JSON.parse(line.slice(at, line.lastIndexOf("}") + 1)); } catch { continue; }
  const s = m.sessionId ?? "";
  if (line.includes("SEND")) { sent.set(s + m.id, m); continue; }
  const r = recent.get(s) ?? []; recent.set(s, r);
  if (m.method && /frameNavigated|frameStartedLoading|executionContext|navigatedWithin|loadEvent|domContent/i.test(m.method)) { r.push(m.method + " " + JSON.stringify(m.params).slice(0, 160)); if (r.length > 12) r.shift(); }
  if (m.error) {
    const q = sent.get(s + m.id);
    const text = JSON.stringify(q?.params ?? {});
    if (/callFunctionOn|evaluate/i.test(q?.method ?? "") ) { errors++; if (errors <= 12) console.log("PROTOCOL ERROR", JSON.stringify(m.error), q?.method, text.slice(-420), "\n   last page events:\n     " + r.join("\n     ")); }
  }
  sent.delete(s + m.id);
}
console.log("protocol errors on evaluate:", errors);
