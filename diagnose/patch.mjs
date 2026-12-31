// Print the protocol error that Playwright rewrites into "Execution context was destroyed".
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const files = execSync('grep -rl "Execution context was destroyed, most likely" node_modules/playwright-core/lib').toString().trim().split("\n");
for (const file of files) {
  const source = readFileSync(file, "utf8");
  const patched = source.replace(/function (rewriteError\w*)\((\w+)\)\s*\{/g, (all, _n, arg) => `${all} process.stderr.write("RAW PROTOCOL ERROR: " + ${arg}.message.split("\\n")[0] + "\\n");`);
  writeFileSync(file, patched);
  const at = source.indexOf("Execution context was destroyed, most likely");
  console.log(file, "patched:", patched !== source, "\n", source.slice(Math.max(0, at - 700), at + 120));
}
