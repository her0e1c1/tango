// Writes the beforeAfter.html PR artifact: one self-contained page, screenshots inlined, Before and After side by side.
// Usage: node before-after.mjs <out.html> (<caption> <before.png> <after.png>)...
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

const [out, ...rows] = process.argv.slice(2);
if (!out?.endsWith(".html") || rows.length === 0 || rows.length % 3 !== 0) {
  throw new Error("usage: node before-after.mjs <out.html> (<caption> <before.png> <after.png>)...");
}

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const figure = (label, caption, png) => {
  // A caption passed where a screenshot belongs means the arguments are out of order.
  if (!png.endsWith(".png")) throw new Error(`expected a .png screenshot, got "${png}"`);
  return `<figure><figcaption>${label}</figcaption>
<img alt="${label}: ${escape(caption)}" src="data:image/png;base64,${readFileSync(png).toString("base64")}"></figure>`;
};
const sections = [];
for (let i = 0; i < rows.length; i += 3) {
  const [caption, before, after] = rows.slice(i, i + 3);
  sections.push(`<section>
<h2>${escape(caption)}</h2>
<div class="pair">${figure("Before", caption, before)}
${figure("After", caption, after)}</div>
</section>`);
}

writeFileSync(out, `<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Before and after</title>
<style>body{font:15px system-ui;max-width:1400px;margin:2rem auto;padding:0 1rem}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:1rem}@media (max-width:800px){.pair{grid-template-columns:1fr}}
figure{margin:0}figcaption{font-weight:bold;margin-bottom:.25rem}img{width:100%;border:1px solid #ccc}</style>
<h1>Before and after</h1>
${sections.join("\n")}
`);
