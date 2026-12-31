import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseRef = process.argv[2] ?? "origin/main";
const problems: string[] = [];

// Every push to main deploys to production, so only release versions are allowed: no pre-release or build metadata.
const release = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u;

// The deployment counts PATCH from the history of main, so a pull request may only take the next MINOR or MAJOR.
function allowedVersions(version: string): string[] {
  const match = release.exec(version);
  if (!match) return [];
  const [major, minor] = [Number(match[1]), Number(match[2])];
  return [version, `${major}.${minor + 1}.0`, `${major + 1}.0.0`];
}

const readJson = (file: string) => JSON.parse(readFileSync(path.join(root, file), "utf8"));
const current = readJson("package.json").version;
const lock = readJson("package-lock.json");
const base = JSON.parse(
  execFileSync("git", ["show", `${baseRef}:package.json`], { cwd: root, encoding: "utf8" })
).version;

if (!release.test(current)) problems.push(`package.json: version ${current} is not MAJOR.MINOR.PATCH`);

for (const [source, version] of [
  ["package-lock.json", lock.version],
  ['package-lock.json packages[""]', lock.packages?.[""]?.version],
]) {
  if (version !== current) problems.push(`${source}: version ${version} differs from package.json; run npm install`);
}

const allowed = allowedVersions(base);
if (allowed.length > 0 && !allowed.includes(current)) {
  problems.push(`package.json: version ${current} must be one of ${allowed.join(", ")} after ${baseRef}`);
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exitCode = 1;
}
