import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { collect, files, idsOf, read, root, specPattern, type Scenario } from "./test-cases.ts";

const write = process.argv.includes("--write");
const problems: string[] = [];
const outputs = new Map<string, string>();
const documents = new Map<string, string>();
const definitions = Map.groupBy(collect(), (item) => item.id);
const kinds = new Map([
  ["normal", "正常系"],
  ["error", "異常系"],
  ["both", "正常系 / 異常系"],
]);
const categories = new Map([
  ["e2e", ["read", "write", "batch"]],
  ["integration/firestore", ["read", "write", "batch"]],
  ["integration/playwright", ["interaction", "render"]],
  ["unit/fsrs", ["read", "write"]],
  [
    "unit/store",
    ["state-change", "scope-reset", "persistence", "initial", "visibility", "validation", "compatibility"],
  ],
]);

interface Entry {
  id: string;
  title: string;
  document: string;
  category: string;
  kind: string;
  order: number;
  extra: string;
  scenarios: Scenario[];
  fixture: string | undefined;
}

function areaOf(scenario: Scenario) {
  if (scenario.file.startsWith("src/")) return scenario.id.startsWith("UNIT-FSRS-") ? "unit/fsrs" : "unit/store";
  if (scenario.file.startsWith("test/e2e/")) return "e2e";
  return scenario.file.split("/").slice(1, 3).join("/");
}

function required<T>(items: T[], message: string): T {
  const first = items[0];
  if (items.length !== 1 || first === undefined) throw new Error(`${message}, found ${items.length}`);
  return first;
}

function verifyLocation(slug: string, source: Scenario, scenarios: Scenario[], fixture: string | undefined) {
  const { id } = source;
  const area = areaOf(source);
  if (area === "e2e" || area === "integration/firestore") {
    required(scenarios, `${id}: expected one test definition`);
    if (!id.startsWith(`${area === "e2e" ? "" : "FIRESTORE-"}${slug.toUpperCase()}-`))
      throw new Error(`${id}: incorrect document name`);
  }
  if (area === "e2e") {
    required(source.titles, `${id}: expected one E2E test`);
    if (
      source.file !== `test/e2e/${slug}.spec.ts` ||
      !fixture ||
      !/^[a-z0-9-]+$/u.test(fixture) ||
      !existsSync(path.join(root, `docs/test/e2e/fixture/${fixture}.yaml`))
    )
      throw new Error(`${id}: invalid E2E file or fixture`);
  } else if (fixture) throw new Error(`${id}: unexpected fixture`);
}

function metadata(id: string, scenarios: Scenario[]) {
  const annotations = scenarios.flatMap((item) =>
    [
      ...item.comments.matchAll(
        /^\s*\/\/ @case (\S+) (.+)((?:\n[ \t]*\/\/ (?:@(?:title|anchor|related|when) |\|).*)*)/gmu
      ),
    ]
      .filter((match) => match[1] === id)
      .map((match) => ({ item, header: match[2] ?? "", extra: (match[3] ?? "").replace(/^\s*\/\/ /gmu, "") }))
  );
  const { item: source, header, extra } = required(annotations, `${id}: expected one @case on a matching test`);
  const area = areaOf(source);
  const [slug, position, category, kindName, fixture, ...unexpected] = header.split(" ");
  const kind = kinds.get(kindName ?? "");
  const order = Number(position);
  if (
    !slug ||
    !/^[a-z]+(?:-[a-z]+)*$/u.test(slug) ||
    !category ||
    !categories.get(area)?.includes(category) ||
    !kind ||
    !Number.isSafeInteger(order) ||
    order < 1 ||
    unexpected.length
  )
    throw new Error(`${id}: invalid @case fields: ${header}`);
  const document = `${area}/${slug}`;
  verifyLocation(slug, source, scenarios, fixture);
  const title = extra.match(/^@title (.+)$/mu)?.[1] ?? source.titles[0];
  if (!title) throw new Error(`${id}: missing title`);
  return {
    id,
    document,
    category,
    kind,
    order,
    extra,
    scenarios,
    fixture,
    title: title.charAt(0).toUpperCase() + title.slice(1),
  };
}

function links(text: string) {
  for (const [, ref] of text.matchAll(/\]\(([^)]+)\)/gu)) {
    const id = ref?.split("#")[1]?.toUpperCase();
    if (id && /^[A-Z-]+-\d+$/u.test(id) && !definitions.has(id)) problems.push(`Retired link: ${ref}`);
  }
  return text;
}

function collectHeaders() {
  const sources = new Set([...definitions.values()].flat().map((item) => item.file));
  for (const file of sources) {
    const source = read(file);
    for (const [, key, description] of source.matchAll(/^ *\/\/ @document (\S+) (.+)$/gmu)) {
      if (!key || !description || documents.has(key)) throw new Error(`${file}: duplicate or invalid document ${key}`);
      documents.set(key, links(description));
    }
    for (const [, id] of source.matchAll(/^ *\/\/ @case (\S+)/gmu)) {
      if (!id || !definitions.has(id)) problems.push(`${file}: unused case ${id}`);
    }
  }
}

function examples(entry: Entry, titles: string[], initial: boolean) {
  const lines: string[] = [];
  if (initial && entry.fixture) lines.push(`- Fixture: [\`${entry.fixture}\`](./fixture/${entry.fixture}.yaml)`);
  if (titles.length > 1 || (entry.scenarios.length > 1 && entry.id.startsWith("PLAYWRIGHT-")))
    lines.push(...titles.map((value) => `- ${value.replaceAll("\n", " ")}`));
  return lines;
}

function scenarioSteps(scenario: Scenario, entry: Entry) {
  const steps = [...scenario.steps];
  const when = entry.extra.match(/^@when (.+)$/mu)?.[1];
  if (when && !steps.some((step) => step.startsWith("When:")))
    steps.splice(
      steps.findIndex((step) => step.startsWith("Then:")),
      0,
      `When: ${when}`
    );
  if (
    !steps[0]?.startsWith("Given:") ||
    !steps.some((step) => step.startsWith("When:")) ||
    !steps.at(-1)?.startsWith("Then:")
  )
    problems.push(`${scenario.file}:${scenario.line} ${scenario.id} incomplete scenario`);
  return steps;
}

function phaseLines(scenario: Scenario, steps: string[], inputs: string[]) {
  const lines: string[] = [];
  let previous = "";
  for (const step of steps) {
    if (step.startsWith("| ")) {
      if (!lines.at(-1)?.startsWith("| ")) lines.push("");
      lines.push(step);
      continue;
    }
    const [, phase, text] = /^(Given|When|Then): (.+)$/u.exec(step) ?? [];
    if (!phase || !text) throw new Error(`${scenario.id}: expected Given, When or Then in ${step}`);
    if (phase !== previous) lines.push("", `${phase}:`, "");
    if (!previous) lines.push(...inputs);
    lines.push(`- ${text}`);
    previous = phase;
  }
  return lines;
}

function scenarioText(scenario: Scenario, entry: Entry, initial: boolean) {
  const lines = phaseLines(scenario, scenarioSteps(scenario, entry), examples(entry, scenario.titles, initial));
  const rows = entry.extra.match(/^\|.+$/gmu);
  if (initial && rows) lines.splice(lines.indexOf("When:") - 1, 0, "", ...rows);
  return lines.join("\n");
}

function renderEntry(entry: Entry) {
  const { id, title, category, kind, extra } = entry;
  const alias = extra.match(/^@anchor (.+)$/mu)?.[1];
  const related = extra.match(/^@related (.+)$/mu)?.[1];
  const header = [
    `<a id="${id.toLowerCase()}"></a>`,
    `### ${id} ${title}`,
    `カテゴリ: \`${category}\``,
    `区分: ${kind}`,
  ];
  if (related) header.push(`関連仕様: ${links(related)}`);
  const body = entry.scenarios.map((scenario, i) => scenarioText(scenario, entry, i === 0)).join("\n");
  return (alias ? `<a id="${alias}"></a>\n` : "") + header.join("\n\n") + "\n" + body;
}

function targetLabel(name: string) {
  return name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
function row(entry: Entry, index = false) {
  const { id, category, document, kind, title } = entry;
  const slug = path.basename(document);
  const link = (index ? `./${slug}.md` : "") + "#" + id.toLowerCase();
  const text = title.replaceAll("|", "\\|").replaceAll("[", "\\[").replaceAll("]", "\\]").replaceAll("\n", " ");
  return `| ${id} | ${index ? targetLabel(slug) : category} | ${kind} | [${text}](${link}) |`;
}
function table(entries: Entry[], index = false) {
  return [
    `| ID | ${index ? "対象" : "カテゴリ"} | 区分 | テストケース |`,
    "| --- | --- | --- | --- |",
    ...entries.map((entry) => row(entry, index)),
  ].join("\n");
}

function renderDocuments() {
  collectHeaders();
  const store: Entry[] = [];
  const entries = Array.from(definitions, ([id, items]) => metadata(id, items));
  const groups = Map.groupBy(entries, (item) => item.document);
  for (const [name, cases] of [...groups].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const purpose = documents.get(name);
    if (!purpose) throw new Error(`${name}: missing @document`);
    cases.sort((a, b) => a.order - b.order);
    if (new Set(cases.map((item) => item.order)).size !== cases.length) problems.push(`${name}: duplicate position`);
    if (name.startsWith("unit/store/")) store.push(...cases);
    const [title, description] = purpose.split(" | ");
    if (!title || !description) throw new Error(`${name}: invalid title or purpose`);
    outputs.set(
      `docs/test/${name}.md`,
      [
        `# ${title} テスト仕様書`,
        "## 目的",
        description,
        "## テストケース",
        table(cases),
        ...cases.map(renderEntry),
      ].join("\n\n") + "\n"
    );
  }
  outputs.set("docs/test/unit/store/README.md", `# Store 単体テスト仕様書\n\n${table(store, true)}\n`);
  for (const name of documents.keys()) if (!groups.has(name)) problems.push(`${name}: document has no cases`);
}

function checkReferences() {
  const references = [
    ...files("src", specPattern),
    ...files("test/integration", specPattern, false),
    ...files("test/property", specPattern),
  ];
  for (const file of references) {
    for (const [, label] of read(file).matchAll(/["'`]((?:\[?[A-Z]+(?:-[A-Z]+)*-\d{2,}\]?(?:\s+|(?=["'`])))+)/gu)) {
      for (const id of idsOf(label ?? "")) if (!definitions.has(id)) problems.push(`${file}: unknown case ${id}`);
    }
  }
  for (const file of files("docs/test", /\.md$/u)) {
    if (!outputs.has(file) && !["README.md", "AGENTS.md"].includes(path.basename(file)))
      problems.push(`${file}: unexpected specification`);
  }
}

renderDocuments();
checkReferences();
const changed = [...outputs].filter(([file, content]) => !existsSync(path.join(root, file)) || read(file) !== content);
if (!write) for (const [file] of changed) problems.push(`${file}: run npm run generate:test-specs`);
if (problems.length) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exitCode = 1;
} else {
  if (write) for (const [file, content] of changed) writeFileSync(path.join(root, file), content);
  process.stdout.write(`${definitions.size} test cases, ${outputs.size} documents, ${changed.length} updated.\n`);
}
