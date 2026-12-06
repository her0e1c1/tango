import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems: string[] = [];

// Presentational component modules use PascalCase file names; lowercase modules such as style helpers are not targets.
// Pages and Containers connect state and are covered by integration stories instead.
const presentational = /^src\/(?:(?:entities|features|pages)\/[^/]+\/ui|shared\/ui)\/(?:.+\/)?[A-Z]\w*\.tsx$/u;
const connected = /(?:Page|Container)\.tsx$/u;

const sources = readdirSync(path.join(root, "src"), { encoding: "utf8", recursive: true })
  .map((file) => path.posix.join("src", file.split(path.sep).join("/")))
  .filter((file) => presentational.test(file) && !connected.test(file) && !/\.(?:stories|spec)\.tsx$/u.test(file));

for (const file of sources) {
  const source = readFileSync(path.join(root, file), "utf8");
  const components = [...source.matchAll(/^export (?:default )?(?:function|const) ([A-Z]\w*)/gmu)].map(
    ([, name]) => name
  );
  if (components.length === 0) continue;

  const story = file.replace(/\.tsx$/u, ".stories.tsx");
  if (!existsSync(path.join(root, story))) {
    problems.push(`${file}: add ${path.basename(story)} next to it covering ${components.join(", ")}`);
    continue;
  }
  const storySource = readFileSync(path.join(root, story), "utf8");
  for (const name of components) {
    if (!new RegExp(`\\b${name}\\b`, "u").test(storySource))
      problems.push(`${story}: cover exported component ${name}`);
  }
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exitCode = 1;
}
