import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { JSONReport, JSONReportSuite } from "@playwright/test/reporter";
import ts from "typescript";

export const root = fileURLToPath(new URL("../", import.meta.url));
export const read = (file: string) => readFileSync(path.resolve(root, file), "utf8");
export const files = (directory: string, pattern: RegExp, recursive = true) =>
  readdirSync(path.resolve(root, directory), { encoding: "utf8", recursive })
    .filter((file) => pattern.test(file))
    .sort()
    .map((file) => path.posix.join(directory, file));

const prefix = /^((?:\[?[A-Z]+(?:-[A-Z]+)*-\d{2,}\]?(?:\s+|$))+)/u;
export function idsOf(label: string) {
  return label.match(prefix)?.[1]?.match(/[A-Z]+(?:-[A-Z]+)*-\d{2,}/gu) ?? [];
}

export interface Scenario {
  id: string;
  file: string;
  line: number;
  titles: string[];
  steps: string[];
  comments: string;
}

function walk(node: ts.Node, callback: (call: ts.CallExpression) => void) {
  if (ts.isCallExpression(node)) callback(node);
  ts.forEachChild(node, (child) => walk(child, callback));
}

function describeInput(span: ts.TemplateSpan) {
  const value = span.expression;
  const input = ts.isCallExpression(value)
    ? value.arguments[0]
    : ts.isPropertyAccessExpression(value)
      ? value.name
      : ts.isBinaryExpression(value)
        ? value.left
        : value;
  if (!input || !ts.isIdentifier(input)) throw new Error(`Specify the input in ${span.getText()}`);
  return `\`{${input.text}}\`${span.literal.text}`;
}

function stepNames(body: ts.Node) {
  const names: string[] = [];
  walk(body, (call) => {
    if (call.expression.getText() !== "test.step") return;
    const title = call.arguments[0];
    if (title && ts.isStringLiteralLike(title)) names.push(title.text);
    else if (title && ts.isTemplateExpression(title)) {
      // Iteration variables name input dimensions. Concrete variants come from the collected test titles.
      names.push(title.head.text + title.templateSpans.map(describeInput).join(""));
    } else throw new Error(`Expected a named step in ${call.getSourceFile().fileName}`);
  });
  return names;
}

// Collection expands ordinary TypeScript loops, conditionals and shared IDs without running any test bodies.
function playwrightTitles(directory: string, config: string) {
  const cli = fileURLToPath(import.meta.resolve("@playwright/test/cli"));
  const result: JSONReport = JSON.parse(
    execFileSync(process.execPath, [cli, "test", "--config", config, "--list", "--reporter=json"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    })
  );
  const titles = new Map<string, string[]>();
  function visit(suite: JSONReportSuite) {
    for (const spec of suite.specs) {
      const location = `${directory}/${spec.file}:${spec.line}:${spec.column}`;
      if (spec.tests.some((test) => test.expectedStatus !== "passed")) throw new Error(`${location}: inactive test`);
      titles.set(location, [...(titles.get(location) ?? []), spec.title]);
    }
    for (const child of suite.suites ?? []) visit(child);
  }
  for (const suite of result.suites) visit(suite);
  return titles;
}

function vitestTitles(call: ts.CallExpression) {
  const title = call.arguments[0];
  if (!title || !ts.isStringLiteralLike(title))
    throw new Error(`${call.getSourceFile().fileName}: expected a literal test title`);
  if (!title.text.startsWith("$id ")) return [title.text];
  const each = call.expression;
  if (!ts.isCallExpression(each)) throw new Error("Expected it.each");
  const rows = each.arguments[0];
  const array = rows && ts.isAsExpression(rows) ? rows.expression : rows;
  if (!array || !ts.isArrayLiteralExpression(array)) throw new Error("Expected a literal case table");
  return array.elements.map((row) => {
    const values = new Map<string, string>();
    if (ts.isObjectLiteralExpression(row)) {
      for (const property of row.properties) {
        if (ts.isPropertyAssignment(property) && ts.isStringLiteralLike(property.initializer))
          values.set(property.name.getText(), property.initializer.text);
      }
    }
    return title.text.replace(/\$(\w+)/gu, (token, key: string) => values.get(key) ?? token);
  });
}

function groupTitles(labels: string[], location: string) {
  const groups = new Map<string, string[]>();
  for (const label of labels) {
    const ids = idsOf(label);
    if (!ids.length) throw new Error(`${location}: missing case ID in ${label}`);
    for (const id of ids) groups.set(id, [...(groups.get(id) ?? []), label.replace(prefix, "").trim()]);
  }
  return groups;
}

function isDefinition(call: ts.CallExpression, browser: boolean) {
  if (!ts.isExpressionStatement(call.parent)) return false;
  const expression = call.expression;
  const callee = ts.isCallExpression(expression) ? expression.expression.getText() : expression.getText();
  if (!browser && /^(?:it|test|describe)\.(?:skip|only|todo|fails)\b/u.test(callee))
    throw new Error(`${call.getSourceFile().fileName}: inactive or focused suite or test`);
  return browser ? callee === "test" : callee === "it" || callee === "it.each";
}

function phasesIn(body: ts.Node, browser: boolean) {
  if (browser) return stepNames(body);
  return [...body.getText().matchAll(/^\s*\/\/ ((?:Given|When|Then): .+|\| .+ \|)$/gmu)].map((match) => match[1] ?? "");
}

function sharedGiven(call: ts.CallExpression, browser: boolean) {
  const hook = browser ? "test.beforeEach" : "beforeEach";
  const setup: string[] = [];
  // Only direct hooks of enclosing scopes apply. Outer suites run before inner ones.
  for (let scope: ts.Node | undefined = call.parent; scope; scope = scope.parent) {
    if (!ts.isBlock(scope) && !ts.isSourceFile(scope)) continue;
    const steps = scope.statements.flatMap((statement) => {
      if (!ts.isExpressionStatement(statement)) return [];
      const { expression } = statement;
      if (!ts.isCallExpression(expression) || expression.expression.getText() !== hook) return [];
      return phasesIn(expression, browser).filter((step) => step.startsWith("Given:"));
    });
    setup.unshift(...steps);
  }
  return setup;
}

function testSteps(call: ts.CallExpression, location: string, browser: boolean) {
  const body = call.arguments.find((node) => ts.isArrowFunction(node) || ts.isFunctionExpression(node));
  if (!body) throw new Error(`${location}: missing test body`);
  return [...sharedGiven(call, browser), ...phasesIn(body, browser)];
}

function validateIds(file: string, labels: string[], groups: Map<string, string[]>, location: string) {
  if (file.startsWith("test/integration/playwright/") && [...groups.keys()].some((id) => !id.startsWith("PLAYWRIGHT-")))
    throw new Error(`${location}: expected a PLAYWRIGHT- case ID`);
  if (file.startsWith("src/") && [...groups.keys()].some((id) => !/^UNIT-(?:STORE|FSRS)-/u.test(id)))
    throw new Error(`${location}: expected a Store or FSRS case ID`);
  if (file.startsWith("test/e2e/") && labels.some((label) => idsOf(label).length !== 1))
    throw new Error(`${location}: expected one ID per test`);
  if (file.startsWith("test/integration/firestore/") && groups.size !== 1)
    throw new Error(`${location}: expected one ID per definition`);
}
function collectFile(file: string, listed?: Map<string, string[]>) {
  const source = read(file);
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const definitions: Scenario[] = [];
  walk(tree, (call) => {
    if (!isDefinition(call, Boolean(listed))) return;
    const pos = tree.getLineAndCharacterOfPosition(call.getStart());
    const line = pos.line + 1;
    const location = `${file}:${line}:${pos.character + 1}`;
    const labels = listed ? listed.get(location) : vitestTitles(call);
    if (!labels) throw new Error(`${location}: no collected test`);
    listed?.delete(location);
    if (file.startsWith("src/") && !labels.some((label) => /^\[?UNIT-/u.test(label))) return;
    // Biome moves leading comments on an unbraced loop body above the loop.
    let statement: ts.Node = call.parent;
    while (ts.isForOfStatement(statement.parent) || ts.isForStatement(statement.parent)) statement = statement.parent;
    const comments = source.slice(statement.getFullStart(), call.getStart());
    const steps = testSteps(call, location, Boolean(listed));
    const groups = groupTitles(labels, location);
    validateIds(file, labels, groups, location);
    for (const [id, titles] of groups) definitions.push({ id, titles, file, line, comments, steps });
  });
  return definitions;
}

export const specPattern = /\.spec\.tsx?$/u;
export function collect() {
  const cases: Scenario[] = [];
  for (const [directory, config] of [
    ["test/e2e", "playwright.config.ts"],
    ["test/integration/playwright", "playwright.integration.config.ts"],
  ] as const) {
    const listed = playwrightTitles(directory, config);
    for (const file of files(directory, specPattern)) cases.push(...collectFile(file, listed));
    if (listed.size) throw new Error(`Unresolved Playwright definitions: ${[...listed.keys()].join(", ")}`);
  }
  for (const file of files("test/integration/firestore", specPattern)) cases.push(...collectFile(file));
  for (const file of files("src", specPattern))
    if (/UNIT-(?:FSRS|STORE)-/u.test(read(file))) cases.push(...collectFile(file));
  return cases;
}
