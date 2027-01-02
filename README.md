<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/tango-logo-dark.svg">
    <img src="./public/tango-logo.svg" alt="Tango" width="216" height="64">
  </picture>
</h1>

## Demo

You can access to the page for **demo** here: https://tango-ts.web.app

Demo data is stored in Firestore and may be **deleted** without notice.

## Storybook

Browse the latest Storybook at https://her0e1c1.github.io/tango/. Updates are published automatically from `main`.

Run Storybook locally with:

```bash
mise run storybook
```

The `Integration/Screens` stories render every application route with deterministic authentication, remote collections,
configuration, and study progress; `Integration/AppLayout` shows the layout that most routes share. Neither requires a
Firebase project or emulator.

## Development

### Setup for development

```bash
mise install
mise run init
```

This installs the pinned Node.js and npm versions, creates `.env` from `.env.example` if it does not already exist,
and installs npm packages.

### Start Server

```bash
mise run dev
```

This starts a Firestore emulator on `localhost:8080` and a Firebase Auth emulator on `localhost:9099`, then runs the Vite
dev server and opens the app. The Firebase Emulator UI is not part of this setup.

## Test

The test task runs the application unit tests and sample Python tests:

```bash
mise run test
# You can also pass a specified file
mise run test-unit -- ./src/entities/card/model/rules.spec.ts
```

Run a specific suite with the commands below. The integration task starts the Firestore emulator automatically:

```bash
mise run test-unit
mise run test-integration
mise run test-sample
# Builds Storybook and checks every story for render errors, accessibility violations, and horizontal overflow
mise run test-storybook
# Starts `npm run storybook` and checks that its first page opens in a browser without errors
npm run test:storybook-dev
```

The two Storybook checks need the Chromium build that Playwright pins, which `mise run init` does not install. Before the
first run, install it with `npx playwright install chromium`, or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to an
existing Chromium executable.

Firestore persistence, subscription, and security-rule contracts and case IDs are documented in the
[Firestore integration test contracts and instructions](./docs/test/integration/firestore/AGENTS.md).

### Generated Test Specifications

The tests own the case descriptions. Edit their English titles, Given / When / Then descriptions, and metadata,
then regenerate the 53 specifications under `docs/test` and the Store index. Commit the generated Markdown with
the tests. Keep the existing E2E, Firestore, Playwright, FSRS, and Store document groups, stable IDs, categories,
normal/error classification, fixtures, related contracts, and observable behavior.

```bash
npm run generate:test-specs
npm run lint:test-specs
npm run lint:markdown
```

`lint:test-specs` checks that all generated files match the tests and validates their metadata and ID references.
It collects Playwright definitions with `--list` and reads TypeScript without executing test bodies, browsers, or
emulators. Run the affected test suite to verify the behavior. Generation and reference checks do not prove that
assertions cover the entire contract or that tests pass.

Put metadata in `//` comments immediately before the owning `test`, `it`, or `it.each` definition. Declare each
case exactly once, including when several Playwright or unit definitions share its ID. Declare each document once
in a test source that contributes a case to it.

```typescript
// @document unit/fsrs/classification FSRS Classification Unit | Check learning status at a fixed reference time.
// @case UNIT-FSRS-CLASSIFICATION-01 classification 1 read normal
it("UNIT-FSRS-CLASSIFICATION-01 classifies an unrated card as new", () => {
  // Given: A card has no learning state and a fixed reference time.
  const at = Date.parse("2026-09-22T00:00:00.000Z");
  // When: Determine its learning status.
  const result = classifyFsrsState(null, at);
  // Then: Its status is new.
  expect(result).toEqual({ status: "new" });
});
```

- `@document <area>/<slug> <title> | <purpose>` selects the existing output group and its title and purpose.
- `@case <ID> <slug> <position> <category> <kind> [fixture]` selects the document, positive ordering position,
  existing category, and `normal`, `error`, or `both`. The fixture is an E2E YAML basename without `.yaml`, required for E2E and omitted in other layers.
  Positions are unique within a document. They control display order independently of stable ID numbers.
- Playwright uses named `test.step` blocks. Vitest uses English phase comments within each test body. Describe the
  actual inputs, action, and observable assertions, including repeated When / Then phases in execution order.
- Put shared preconditions in the inline `beforeEach` callback with `// Given: ...` or in `test.beforeEach` with
  a named `Given:` step. The generator includes enclosing hooks from the file through nested suites, followed by
  the test's own steps. Keep infrastructure and cleanup notes outside the phase descriptions.
- `@title <behavior>` supplies a shared heading for grouped or parameterized tests. Otherwise the first collected
  title supplies the heading. Use `@when <display event>` only for an existing display-only test with Given and Then
  steps and no explicit When. New tests should describe all three phases directly.
- `@related <Markdown links>` preserves case-level contract links. `@anchor <existing-anchor>` preserves an existing
  additional anchor alongside the generated lowercase ID anchor. Resolve relative links from the output document.
- Consecutive `// | ... |` Markdown table rows immediately after the case metadata preserve input and expected-result
  matrices in Given. Vitest comments can also include table rows after a phase description. Keep the rows aligned
  with the executed parameterized inputs and assertions.
- Playwright step variables appear as placeholders such as `{side}`. Include the actual variant names in the
  parameterized titles so readers can see which inputs the runner collects.

For example, grouped Store cases can keep their shared description and input matrix with the definition.

```typescript
// @case UNIT-STORE-AUTH-02 auth 2 state-change both
// @title Publish only the identity from the latest authentication result
// | Previous identity | New result |
// | --- | --- |
// | Named user A | Anonymous user B without a name |
// | Authentication pending | Linked user A named Alice |
```

The generated documents retain the current title, purpose, case table, category, classification, anchors, and
Given / When / Then format. Their structural labels remain Japanese and their test descriptions may be English.
Maintain shared execution prerequisites in the existing `AGENTS.md` files. Preserve complete contract intent
when revising descriptions, including boundaries and failure cases. Implement and run newly documented cases
instead of adding skipped or empty tests to make generation succeed.

### Vitest Coverage

Run the TypeScript and React unit specs in one Vitest invocation:

```bash
mise run coverage
```

Coverage includes `src/**/*.{ts,tsx}`, including files that no test imports. Specs, stories, and declaration files
are excluded. The committed global thresholds are in `coverage.thresholds` in [`vitest.config.ts`](./vitest.config.ts).
When the full-suite result improves, raise the relevant integer threshold there manually. Do not auto-update
thresholds.

The terminal summary, HTML report, LCOV data, and JSON summary are written to `coverage/`. Open
`coverage/index.html` for details after a failure. These percentages cover Vitest only: sample Python tests use
pytest, and browser behavior is tested separately with Playwright.

### Mutation Testing

[StrykerJS](https://stryker-mutator.io/docs/stryker-js/) changes application code and checks whether the existing
Vitest unit tests detect each change:

```bash
mise run test-mutation
# Reuse a previous local report.
mise run test-mutation -- --incremental
```

Mutation testing uses the unit suite and covers application TypeScript files, excluding specs, stories, and
declarations. It runs separately from `mise run check`. Scores below 80% are reported without failing the command
(`thresholds.break: 0`). Actions emits a warning below 80%; execution and configuration errors still fail.

The **Mutation testing** workflow runs only by manual dispatch on `main`. It forces a full run and saves a baseline.
The **PR mutation testing** workflow uses StrykerJS's standard [incremental mode](https://stryker-mutator.io/docs/stryker-js/incremental/).
It restores only a retained baseline from a successful manual `main` run at the PR's exact base SHA. Without that
baseline, or without application/unit-test file changes, it skips with a reason before installing dependencies.
PR reports are saved for inspection and never used as trusted baselines. Both workflows use read-only permissions
and do not persist checkout credentials.

Incremental mode reuses previous mutant results and detects code/test changes; it is not a strict changed-line
selection and still needs the initial unit-test run. Dependency, configuration, and environment changes are not
automatically detected; refresh the baseline manually when needed. A local incremental run without a report starts
a full run. HTML, JSON, and incremental reports live under the Git-ignored `coverage/mutation/` and are saved in
Actions artifacts.

### E2E Test

Playwright runs the browser-level acceptance suite documented in `docs/test/e2e/`. `mise run e2e` starts isolated
Firestore and Firebase Auth emulators, a healthy Vite preview server from the E2E build, and the official Playwright
Docker image as a remote browser server before running the complete suite. The tests use emulator-backed remote data,
local-only browser data, offline cache behavior, and the Auth emulator's local identity-provider flow; they do not
connect to a real Firebase project or external identity provider. The cases that open the Google popup still need outbound
access to `https://apis.google.com`: the Firebase SDK loads a script from there before it opens the emulator's popup.

```bash
mise run e2e
```

Use `mise run e2e` for the acceptance suite. To pick tests in Playwright's UI, run `mise run e2e:ui`: it starts the same
environment, serves the UI at `http://127.0.0.1:8077` (`E2E_UI_PORT` changes the port), and removes the environment when
you stop it with Ctrl-C. Re-running tests and the cleanup in that UI are not fully verified yet
([#1973](https://github.com/her0e1c1/tango/issues/1973)). `npm run e2e:ui` only opens the UI and does not start the
required app and emulators.

Offline cases require the production build's own service worker. To run them against a Vite dev server, which has none,
set `E2E_VITE_DEV=true`: they then install a test-only cache of the app shell.

Failed local runs retain screenshots under
`test-results/`. PR CI writes an HTML report and captures a trace on the first retry. Trusted `main` CI records
traces for every attempt, including tests passing the first time, and retains the complete `playwright-report`
Actions artifact (HTML, attachments, and traces) using the repository's default retention period,
for both main and PR runs.

To inspect a main-like run privately, explicitly record successful attempts and open the standard HTML report:

```bash
CI=true PLAYWRIGHT_MAIN_TRACE=true mise run e2e
npx playwright show-report playwright-report --host 127.0.0.1
```

The report opens individual traces in the browser without downloading a report ZIP. Keep generated reports private
until their contents and attachments have been reviewed; this opt-in does not enable Pages publication.

The existing Storybook Pages workflow runs E2E once for its source SHA and selects that run's exact artifact ID.
After verification, it copies the complete standard HTML report under
[`e2e/`](https://her0e1c1.github.io/tango/e2e/), preserving attachments and trace-viewer assets alongside Storybook at
the site root. Failed tests keep their artifacts and red CI status; unsuccessful E2E runs leave the current Pages snapshot
unchanged, including Storybook: new Storybook changes wait for a successful E2E run. Report download failures also stop
publication rather than removing an existing report. Stale deployment
candidates are skipped. Test/build jobs have no production credentials, and one combined Pages artifact is deployed.

The Pages workflow publishes the successful trusted-main report unchanged, using the existing artifact rather than a
separate report-preparation pipeline. E2E uses isolated emulator accounts and test fixtures, including unsigned emulator
tokens; never add production credentials, real account sessions, secrets, or personal data to these tests. Review changes
to captured data before publication. Set `E2E_PUBLICATION_VERIFIED: "false"` to omit E2E reports while keeping Storybook
publishable. The summary reports exclusions and never links an old report.

**Pages keeps only the latest published snapshot**, replaced on the next eligible publication. Artifact history uses
the repository's default retention period; expiring Actions artifacts does not remove an idle Pages snapshot. The build summary
records the source SHA, publication run, and any report candidate URL; the deployment job confirms publication.

Each test and retry uses isolated identifiers and storage, so the suite can run fully in parallel locally. CI runs the
same acceptance suite with its configured worker and retry limits.

### Card FSRS

`Card.fsrs` is the sole scheduling state. New, copied, and imported Cards start at `null`; content edits preserve
it. Ratings partially update only `fsrs` and `updatedAt`. Card, Answer, and Session progress are saved
independently; successful writes remain even if another write fails. Session creation and restart use a batch.
`createdAt` remains Card creation time; `updatedAt` is the last document update, including ratings.
The last rating time remains `fsrs.lastReviewedAt`. Card ordering uses creation time or FSRS deadlines, so a rating
is not treated as a content edit.

**Only the owner UID can read a Deck, a Card, and its FSRS, including review timestamps and difficulty.**
UI visibility is not access control. FSRS writes require the Card and Deck owner with a non-anonymous account.
Rules validate the outer Card shape and nullable FSRS map; the application validates all FSRS fields and ranges.
Malformed or missing FSRS fails parsing instead of becoming an unrated Card. Card/Deck tombstones hide the Card
and its embedded state together; physically removing a Card cannot leave a separate state document.
