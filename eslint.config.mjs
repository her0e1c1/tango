import tseslint from "@typescript-eslint/eslint-plugin";
import * as tsParser from "@typescript-eslint/parser";
import { defineConfig } from "eslint/config";
import baselineJs from "eslint-plugin-baseline-js";
import { createConfig as createBoundariesConfig } from "eslint-plugin-boundaries/config";
import reactHooks from "eslint-plugin-react-hooks";
import testingLibrary from "eslint-plugin-testing-library";
import vitest from "@vitest/eslint-plugin";
import playwright from "eslint-plugin-playwright";
import storybook from "eslint-plugin-storybook";

// lint:tsc explicitly selects the native TypeScript 7 compiler through @typescript/native.
// API-based tools use the TypeScript 6 compatibility package; Steiger's TS 5 peers resolve separately.
// Keep application policies separate from test-runner checks.
const sourceFiles = ["src/**/*.{ts,tsx}"];
const storyFiles = ["src/**/*.stories.tsx"];
// Tests and stories use fixtures, mocks, and direct wiring, so production-only type and UI policies exclude them.
const nonProductionFiles = ["src/**/*.{spec,test,stories}.{ts,tsx}"];
// Stories share those production exemptions, but only spec and test modules use Vitest and Testing Library semantics.
const vitestFiles = [
  "src/**/*.{spec,test}.{ts,tsx}",
  "test/integration/*.{spec,test}.{ts,tsx}",
  "test/integration/firestore/**/*.{spec,test}.{ts,tsx}",
  "test/property/**/*.{spec,test}.{ts,tsx}",
];
const playwrightFiles = [
  "test/e2e/**/*.{ts,tsx}",
  "test/integration/playwright/**/*.{ts,tsx}",
  "test/storybook/**/*.ts",
  "playwright.config.ts",
  "playwright.integration.config.ts",
  "playwright.storybook.config.ts",
  "playwright.storybook-dev.config.ts",
];
// A later flat-config block replaces a rule's options for the files it matches, so policies sharing
// no-restricted-syntax would switch each other off. Each policy gets its own alias of this selector rule instead.
const restrictedSyntax = {
  meta: { schema: { type: "array", items: { type: "object", required: ["selector", "message"] } } },
  create: (context) => {
    const visitors = {};
    for (const { selector, message } of context.options) {
      const previous = visitors[selector];
      visitors[selector] = (node) => {
        previous?.(node);
        context.report({ node, message });
      };
    }
    return visitors;
  },
};
const policy = {
  rules: Object.fromEntries(
    ["react-compiler", "placement", "slice-index", "action-shape", "knip-config"].map((name) => [name, restrictedSyntax])
  ),
};
// no-restricted-imports uses gitignore patterns: a directory also matches its descendants.
const apiImports = {
  group: ["../**/api", "@/**/api", "firebase/*"],
  allowTypeImports: true,
  message: "Presentational UI must receive persistence operations through props.",
};
const presentationImports = [
  apiImports,
  {
    group: ["../**/model", "@/entities", "@/entities/*"],
    allowTypeImports: true,
    message: "Presentational UI must receive state and workflows through props.",
  },
];
const firestoreImports = {
  group: ["firebase/firestore"],
  allowTypeImports: true,
  message: "Use Entity public APIs for domain persistence.",
};
const routerImports = {
  group: ["react-router", "react-router-dom"],
  message: "Presentational UI has no routing; report intent through callbacks.",
};
const pageRouteImports = ["react-router", "react-router-dom"].map((name) => ({
  name,
  importNames: ["useParams"],
  message: "Import useParams only in *Page components under src/pages/*/ui/.",
}));

// Flat config composes every matching block. Shared React and parsing checks come first, followed by narrower policies.
export default defineConfig(
  { linterOptions: { noInlineConfig: true }, plugins: { policy } },
  {
    files: [...sourceFiles, ...vitestFiles, ...playwrightFiles],
    languageOptions: {
      parser: tsParser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      complexity: "error",
      "max-depth": "error",
      // Knip skips exports tagged this way; remove unused code or configure real entry points instead.
      "no-warning-comments": ["error", { terms: ["@public", "@beta", "@alias", "@ignore"], location: "anywhere" }],
    },
  },
  {
    files: ["knip.ts"],
    languageOptions: { parser: tsParser },
    rules: {
      // Allow only entry-point and plugin settings, so new suppression options fail closed.
      "policy/knip-config": ["error",
        { selector: "Property:not([key.name=/^(entry|project|vitest|config)$/])",
          message: "Do not suppress Knip findings; remove unused code or configure real entry points." },
        { selector: "Literal[value=/^!/], TemplateElement[value.raw=/^!/]",
          message: "Do not exclude files from Knip; remove unused code or configure real entry points." },
      ],
    },
  },
  // Support only browsers in Baseline Widely Available. Biome's useBaseline covers CSS, and Vite's default build target
  // covers syntax. Vite adds no API polyfills, so shipped code must not call newer APIs.
  {
    files: sourceFiles,
    ignores: nonProductionFiles,
    plugins: { "baseline-js": baselineJs },
    rules: {
      "baseline-js/use-baseline": ["error", {
        available: "widely",
        includeWebApis: { preset: "type-aware" },
        includeJsBuiltins: { preset: "type-aware" },
        ignoreFeatures: [
          // isComposing and repeat work in every supported browser except for edge cases in IME and multi-key input.
          // The plugin can only ignore the whole feature, so this also allows KeyboardEvent.code.
          "keyboard-events",
          // indexedDB.databases() became widely available in November 2026, after the plugin's bundled data.
          "indexeddb",
        ],
      }],
    },
  },
  // Hook correctness and React Compiler compatibility must hold in production, tests, and stories alike.
  {
    files: [...sourceFiles, "test/integration/playwright/**/*.tsx"],
    // React Compiler is enabled in Vite, so this preset checks both Hooks semantics and compiler-incompatible patterns.
    extends: [reactHooks.configs.flat["recommended-latest"]],
    rules: {
      // React Compiler owns routine memoization, so manual caches would duplicate its work and add dependency lists
      // that can become stale.
      // Match identifiers rather than imports alone so qualified calls such as React.useMemo cannot bypass the policy.
      "policy/react-compiler": [
        "error",
        {
          selector: "Identifier[name='useCallback']",
          message: "Do not use useCallback; rely on React Compiler memoization.",
        },
        {
          selector: "Identifier[name='useMemo']",
          message: "Do not use useMemo; rely on React Compiler memoization.",
        },
      ],
    },
  },
  // Steiger owns FSD dependency direction and public APIs.
  // This guard only keeps src closed to supported top-level layers.
  createBoundariesConfig({
    files: sourceFiles,
    settings: {
      "boundaries/elements": [
        {
          // One classification is enough because this block checks membership, while Steiger distinguishes the layers.
          type: "source",
          // Recognize only the top-level layers supported by the project's FSD architecture.
          pattern: "src/{app,entities,features,pages,shared,widgets}/**",
          // Require a complete project-relative match so a matching suffix inside an unsupported tree is not accepted.
          partialMatch: false,
        },
      ],
      // Vite's ambient declaration lives at src root and intentionally has no FSD layer ownership.
      "boundaries/ignore": ["src/vite-env.d.ts"],
    },
    rules: {
      // Fail closed when a new source file is placed outside an approved top-level layer.
      "boundaries/no-unknown-files": "error",
    },
  }),
  // Reject files whose location alone breaks the repository's placement policy.
  ...[
    {
      files: ["src/pages/**/api/**"],
      message: "Pages have no api/ segment. Put domain data access in entities/<entity>/api/ and import it from @/entities/<entity>.",
    },
    {
      files: ["src/pages/**/types.ts"],
      message: "Pages have no types.ts. Define each type in the module that owns it.",
    },
    {
      files: ["src/pages/*/ui/**/*Container.{ts,tsx}"],
      message: "Pages have no *Container files. Compose in the *Page.tsx file with non-exported helpers.",
    },
    {
      files: ["src/pages/*/ui/**/{component,components,container,containers}/**"],
      message: "Organize Page ui/ by UI meaning, such as toolbar/, not by technical category.",
    },
    {
      files: ["src/entities/*/model/**/{actions,queries,helpers,utils,service}/**", "src/entities/*/model/**/{helpers,utils,service}.{ts,tsx}"],
      message: "Entities have no actions/, queries/, or generic buckets. Name model files after the domain concept.",
    },
    {
      files: ["src/entities/*/api/**"],
      ignores: [
        "src/entities/*/api/{document,firestore}.ts",
        "src/entities/auth/api/{signInWithGoogle,signOutCurrentUser}.ts",
        "src/entities/card/api/replica.ts",
      ],
      message: "Entity api/ holds only document.ts and firestore.ts. Integration tests under test/integration/firestore cover it.",
    },
  ].map(({ message, ...block }) => ({
    ...block,
    rules: { "policy/placement": ["error", { selector: "Program", message }] },
  })),
  // Apply type-dependent correctness rules only to shipped code.
  // Tests and stories keep the shared checks without this stricter preset.
  {
    files: sourceFiles,
    ignores: nonProductionFiles,
    plugins: {
      // The selected rule-only preset entry still refers to this plugin namespace, so register it explicitly.
      "@typescript-eslint": tseslint,
    },
    // Select only the preset's final type-aware rules.
    // Parsing is configured above, while Biome owns general syntax and style checks.
    extends: [tseslint.configs["flat/strict-type-checked-only"].at(-1)],
    rules: {
      // Concise callbacks often forward void-returning setters.
      // Allow that form without allowing void in value-producing expressions.
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      // The strict preset omits this rule. Adding a union member must fail every switch that does not handle it.
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
  {
    files: sourceFiles,
    ignores: ["src/pages/*/ui/**/*Page.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { paths: pageRouteImports }],
    },
  },
  {
    files: ["src/pages/*/{model,ui}/**/*.{ts,tsx}"],
    ignores: [...nonProductionFiles, "src/pages/*/ui/**/*Page.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { paths: pageRouteImports, patterns: [firestoreImports] }],
    },
  },
  {
    files: ["src/pages/*/ui/**/*Page.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [firestoreImports] }] },
  },
  // Feature UI receives state, workflows, and navigation through props.
  {
    files: ["src/features/*/ui/**/*.{ts,tsx}"],
    ignores: nonProductionFiles,
    rules: { "no-restricted-imports": ["error", { patterns: [...presentationImports, routerImports] }] },
  },
  {
    files: ["src/pages/*/ui/**/*.{ts,tsx}"],
    ignores: [...nonProductionFiles, "src/pages/*/ui/**/*Page.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: pageRouteImports,
        patterns: [
          ...presentationImports,
          firestoreImports,
          {
            group: ["@/features", "@/features/*"],
            importNamePattern: "^use[A-Z]",
            allowTypeImports: true,
            message: "Only a Page may connect to a Feature hook.",
          },
        ],
      }],
    },
  },
  {
    files: ["src/widgets/*/ui/**/*.{ts,tsx}", "src/shared/ui/**/*.{ts,tsx}"],
    ignores: [...nonProductionFiles, "src/widgets/*/ui/**/*Container.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { paths: pageRouteImports, patterns: [apiImports] }],
    },
  },
  {
    files: ["src/entities/*/ui/**/*.{ts,tsx}"],
    ignores: nonProductionFiles,
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          apiImports,
          routerImports,
          { group: ["../**/model/store", "../**/model/store.*", "../**/model/hooks", "../**/model/hooks.*", "zustand"],
            allowTypeImports: true,
            message: "Entity UI receives state through props; connect stores and hooks in a Page." },
        ],
      }],
    },
  },
  {
    files: ["src/entities/*/model/store.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: pageRouteImports,
        patterns: [{ ...apiImports, message: "Entity stores hold synchronous local state; perform external access in api/." }],
      }],
    },
  },
  {
    files: ["src/{entities,features,pages,widgets}/*/index.ts"],
    rules: {
      "policy/slice-index": ["error", {
        selector: "Program > :not(ExportNamedDeclaration[source], ExportAllDeclaration)",
        message: "A slice index.ts only re-exports its public API.",
      }],
    },
  },
  {
    files: ["src/entities/*/model/types.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{ regex: ".", allowTypeImports: true, message: "Entity model/types.ts may only import types." }],
      }],
    },
  },
  // Queries may read stores, but cannot depend on state-changing actions. Type contracts remain legal.
  {
    files: ["src/{pages,features}/*/model/queries/**/*.{ts,tsx}"],
    ignores: nonProductionFiles,
    rules: {
      "no-restricted-imports": ["error", {
        paths: pageRouteImports,
        patterns: [
          firestoreImports,
          { group: ["../**/actions", "@/**/model/actions"], allowTypeImports: true,
            message: "Queries must not depend on actions at runtime." },
        ],
      }],
    },
  },
  {
    files: ["src/{pages,features,entities}/*/model/{schema,rules,defaults,fsrs}.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: pageRouteImports,
        patterns: [
          { ...apiImports, message: "Schemas, rules, and defaults stay pure; perform external access in api/." },
          { group: ["react", "react-dom", "zustand", "**/store", "**/store.*"],
            allowTypeImports: true, message: "Schemas, rules, and defaults must stay independent of React and stores." },
        ],
      }],
      "no-restricted-globals": ["error",
        ...["window", "document", "navigator", "location", "localStorage", "sessionStorage", "indexedDB", "fetch", "crypto"]
          .map((name) => ({ name, message: "Schemas, rules, and defaults stay pure; pass browser values in as arguments." })),
      ],
    },
  },
  {
    files: ["src/{pages,features}/*/model/actions/**/*.{ts,tsx}"],
    ignores: nonProductionFiles,
    rules: {
      "policy/action-shape": ["error",
        { selector: "Program > ExportNamedDeclaration > VariableDeclaration",
          message: "Write each action as an ordinary named function declaration." },
        { selector: "Program > ExportNamedDeclaration[declaration=null][source=null][exportKind='value']",
          message: "Export the action at its function declaration." },
        { selector: "Program > ExportNamedDeclaration[exportKind='value'] ~ ExportNamedDeclaration[exportKind='value']",
          message: "Give each action its own file." },
      ],
    },
  },
  {
    files: ["src/shared/lib/submitOnShortcut.ts"],
    rules: {
      // keyCode 229 is the only signal for Safari's IME commit keydown, which arrives after compositionend.
      "@typescript-eslint/no-deprecated": ["error", { allow: [{ from: "lib", name: "keyCode" }] }],
    },
  },
  {
    files: storyFiles,
    extends: [storybook.configs["flat/recommended"]],
    plugins: { "@typescript-eslint": tseslint },
    rules: {
      // Preserve the existing Hooks checks; the Storybook preset otherwise disables this rule.
      "react-hooks/rules-of-hooks": "error",
      // Storybook 10.6's await-interactions misses storybook/test imports. Check their real Promise/thenable types.
      "@typescript-eslint/no-floating-promises": ["error", { checkThenables: true }],
    },
  },
  {
    files: playwrightFiles,
    plugins: { playwright },
    // Biome owns await, timeout, force, and conditional-expect checks (shared with #1015).
    rules: { "playwright/prefer-web-first-assertions": "error" },
  },
  // Co-located tests retain the shared React and source-layout checks, then add test-specific correctness rules.
  // Stories are excluded because they are Storybook render fixtures rather than Vitest suites.
  {
    files: vitestFiles,
    // Vitest validates suites and assertions without applying production policies to integration tests.
    extends: [vitest.configs.recommended],
  },
  {
    files: ["test/integration/firestore/**/*.{spec,test}.{ts,tsx}"],
    rules: {
      // Firebase's helpers assert Rules authorization by resolving or rejecting the real SDK operation.
      "vitest/expect-expect": ["error", { assertFunctionNames: ["expect", "assertSucceeds", "assertFails"] }],
    },
  },
  {
    files: ["src/**/*.{spec,test}.{ts,tsx}"],
    extends: [testingLibrary.configs["flat/react"]],
  },
);
