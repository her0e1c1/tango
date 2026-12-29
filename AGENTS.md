# Repository Instructions

- Be simple.
- Resolve Knip findings by removing unused code or dependencies, or by configuring actual application and tooling entry points.
- Use a task-specific worktree. Reuse one already provided for the task; otherwise, create one from the latest `origin/main`. Never work directly on `main`.
- Before creating or updating a pull request, fetch the latest base branch and rebase the working branch onto it. Verify that the PR diff contains only task-related changes, removing unrelated commits or changes before pushing.
- Do not commit files ignored by `.gitignore`.
- Do not add files under `docs` unless the user explicitly requests them.
- Follow `CONTRIBUTING.md` when creating GitHub issues.
- Write comments, commit messages, pull request titles, and pull request descriptions in English.
- Fill in the `## Verification` table on every pull request. Before and After attachments are required only for `risk:high` and `risk:critical`. Add them before classification when `AUTO_MERGE.md` clearly gives the change one of those labels.
- To add them, attach a screenshot, video, or file from the merge base under `### Before` and from the pull request head under `### After` in `## Verification`. Reference local files in the body, such as `![<what it shows>](./before.png)`, and pass each one to `gh pr edit <PR> --body-file <file> --attach ./before.png --attach ./after.png`. `--attach` takes only images and videos. Drag other files into the body on GitHub. With no UI or nothing to show before, a screenshot of the command output or of the old state works.
- For a `risk:high` or `risk:critical` PR, once it has that label and after each later push, publish two HTML PR artifacts with `gh pr-artifact publish <PR> <file>` (`gh extension install github/gh-pr-artifact`), then re-run `Require evidence`: `evidence.html`, a self-contained verification report, and `beforeAfter.html`, which embeds at least a Before and an After screenshot. The verify-tango skill writes both. Without a UI, screenshots of command output work, and `evidence.html` may be written by hand. CI fails without both artifacts for the current head.
- If `gh` fails in the sandbox, rerun it outside the sandbox.
- Before finishing non-documentation changes, run `mise run check`.
- Always commit and push worktree changes, then create a pull request.
- Open the pull request as a draft and mark it ready only after the review findings are resolved: a ready pull request can merge and deploy automatically ([policy](AUTO_MERGE.md)).

## Review

Delegate independent reviews of the same commit to three reviewers: [simplicity](.codex/agents/reviewer_simplicity.toml), [correctness against specifications](.codex/agents/reviewer_correctness.toml), and [better design proposals](.codex/agents/reviewer_design.toml).

## Architecture

- Follow the current official Feature-Sliced Design layer boundaries, slice isolation, and public API rules. Repository-specific placement rules must stay within those boundaries.
- Prefer FSD v2.1 page-first for screen-specific code, except for the API placement policy below. Move other code to lower layers only when actual reuse justifies it.
- Treat recommended `@feature-sliced/steiger-plugin` rules as constraints. Resolve violations structurally; disable a recommended rule only when the user explicitly requests an exception.
- Move reusable cross-Page workflows to Features, reusable domain concepts, rules, and visual representations to Entities, and broadly reusable technical or UI primitives to Shared.
- UI components define their own props instead of reusing model return types. Keep locale-dependent formatting, such as dates and numbers, in UI rather than model hooks.

### API placement

- Keep domain-specific request functions, Firestore reads, writes, and subscriptions, and persistence parsing and mapping in the owning `entities/<entity>/api/`, regardless of HTTP method or the number of consuming Pages.
- Keep domain-agnostic HTTP/SDK clients and generic transport or storage helpers in Shared, such as `shared/api`.
- Page model code consumes Entity operations through the slice public API (`@/entities/<entity>`). Do not hide domain data access in Page `model/`, `lib/`, or `ui/`.
- Keep Page-specific workflow sequencing in `model/actions/`, and Page-specific state, navigation, and notifications in the Page model layer. Move workflows to Features only for actual cross-Page reuse; do not move these concerns into Entities merely to remove a Page API segment.
- Preserve Entity slice isolation. Do not orchestrate unrelated Entity slices there, or create Page-named Entity slices or a generic `entities/api` bucket.

### Model organization

- Across Pages and Features, put state-changing operations and workflows in `model/actions/`, and read-only getters, selectors, and derived data in `model/queries/`. Queries must not update state or initiate persistence.
- Keep action implementations out of actions objects, action factories, and hooks.
- Provide Page model hooks in `model/` split by the UI that consumes them, each supplying only that consumer's values and bound action callbacks as named properties, not an actions object. Do not hand one consumer the results only another needs. Limit each hook to wiring stores, state hooks, queries, actions, and simple effects; no business rules, validation, derived-data calculations beyond single expressions (see `src/pages/AGENTS.md`), state transitions, or async workflow sequencing. Awaiting an action result solely to perform guarded navigation is allowed.
- State hooks may own state, refs, forms, and resource cleanup, but must not return business-action callbacks. Page models connect them to actions.
- Keep purpose-named operation trigger hooks in `model/actions/`. Page models may connect entry, cleanup, and existing actions through simple effects without a dedicated lifecycle hook.
- Pass only each action's required inputs and state handles, not an entire model. Preserve shared locks, save ordering, retry identities, and pending-work lifetimes when splitting operations.
- Entity `model/store.ts` owns Entity state plus synchronous store reads and updates. Keep Entity React hooks in `model/hooks.ts`. Keep schemas and rules pure, and persistence implementations in `api/`.
- Export reusable operations through the slice public API. Within a slice, import modules directly; do not add internal barrel files.

### Forms

- Form values and schemas contain only fields editable or selectable in that form. Defaults, saved values, and programmatic updates to those fields are allowed.
- Keep non-editable context and system-managed metadata outside the form; combine them with validated values in submit actions.
- Use React Hook Form APIs directly instead of wrapping existing capabilities. Connect `handleSubmit` to actions accepting validated values, not DOM events or `handleSubmit` itself.
- Keep application-specific submission rules, concurrency control, and async lifetime management in model actions, not UI hooks.

### Toasts

- Pages and Features use `showToast` for transient operation results. `shared/ui/toast` owns their duration and dismissal; success and error notifications dismiss automatically after the shared default duration.
- Do not retain toast IDs solely for later dismissal, add page-specific timers, or dismiss on retry, navigation, or unmount.
- Preserve guards against stale async notifications. Persistent warnings and progress displays are outside this rule.

## Coding Style

- Prefer clear names and small functions. Add comments for non-obvious intent, constraints, and invariants; explain why, not what the code does.
- Keep comments consistent with behavior. Remove stale comments and commented-out code.
- Support only browsers in [Baseline](https://web.dev/baseline) Widely Available. Do not add polyfills, fallbacks, or workarounds for older browsers.

## Testing

- Keep specification case IDs in implementation titles and update those references when cases are moved or renumbered.
- Test titles, English phase descriptions, and adjacent metadata own the generated test specifications. Follow [the generation workflow](README.md#generated-test-specifications), run `npm run generate:test-specs` after changes, and commit the generated files with the tests. Preserve the existing document groups and full observable contracts.
- Do not add tests for non-application code. Assert observable behavior through the tested level's public boundary, not implementation details.
- Design production interfaces for production requirements. Do not add or change parameters, dependency objects, callbacks, factories, optional overrides, or exports solely for tests or mocks; use test-side module mocks or spies instead.

### Given / When / Then Mapping

- When adding or changing a test, mark the start of each phase with English `// Given: ...`, `// When: ...`, and `// Then: ...` comments (use `# Given: ...`, `# When: ...`, and `# Then: ...` in Python) so readers can trace the referenced specification's Given / When / Then to setup, actions, and assertions in code. Playwright tests use named `test.step` blocks instead, following their test directory's instructions, without duplicate phase comments.
- Given (setup) establishes the specification's preconditions, When (action) performs the operation or event under test, and Then (assertions) verifies the specified expected results. Calls that establish preconditions belong in Given even when they use the same update function as the action under test.
- When fixtures, `beforeEach`, or helpers provide setup, make their role traceable from the phase comments or E2E steps. Keep assertions that check preconditions in Given and distinguish them from assertions of the expected results under test.
- In parameterized tests, map each row's inputs and expected results to the appropriate phases. When a case repeats actions and assertions, repeat When / Then comments or E2E steps following the specification's sequence.
- When a change only adds phase comments to existing tests, preserve execution order, inputs, expected values, specifications, and case IDs.

### Firestore Integration Tests

- Keep persistence, subscription, and security-rule tests under `test/integration/firestore`, based on contracts in `docs/test/integration/firestore`. Keep browser-facing user flows in E2E tests.
- Each `it` or `it.each` title must include its specification ID. Update title references when specification IDs change. Parameterized rows may share an ID when their inputs and expected results are documented.
- Update the test descriptions and metadata and regenerate the corresponding specification when adding or changing a test, including regressions. Do not mock the Firestore boundary being verified. Distinguish Adapter validation from Rules authorization.

### Playwright Store Integration Tests

- Verify UI and application contracts from `docs/test/integration/playwright` in `test/integration/playwright`. Start from prepared real application stores and exercise real Pages, models, actions, forms, routing, and notifications without connecting to Firestore.
- Use the existing Playwright runner and a test-only Vite entry. Keep setup and external I/O substitutes on the test side; do not add production interfaces solely for tests or replace the Page, model, action, or state transition under test.
- Begin each test title with its specification ID. Parameterized tests may share an ID when the complete input and result matrix is documented. Update its descriptions and metadata and regenerate the corresponding specification when changing a test.
- A controlled I/O success or prepared store update does not prove real persistence, subscriptions, reconnection, or backend authorization. Verify those contracts with the existing Firestore integration layer and user-facing E2E journeys.
- Keep Storybook for visual stories and documentation. `npm run test:storybook` checks every story for render errors, accessibility violations, and horizontal overflow; put other executable UI contracts in Playwright, and preserve visual-state setup when removing assertions.

### Property-Based Tests

- Keep fast-check property tests under `test/property/**/*.spec.{ts,tsx}`, mirroring the tested slice path, and run them with `npm run test:property`. Do not mix them into example-based unit specs.
- Reference the owning runtime contract ID in the outermost `describe` title, as for other unit and integration tests.

### Other Unit and Integration Tests

- Unit tests with dedicated specifications under `docs/test/unit` must reference the relevant `UNIT-*` case ID in the test title. Documentation rules stay in the corresponding `docs/test/unit/**/AGENTS.md`.
- Unit/integration tests without a dedicated unit specification reference the owning runtime contract in `docs/test/integration/playwright` or `docs/test/e2e`. Include at least one existing case ID in the outermost `describe` title, or the test title when there is no `describe`.
- Co-locate unit tests under `src/**/*.spec.{ts,tsx}` for deterministic rules, state transitions, validation, and module or component behavior without real external services.
- Put integration tests under `test/integration/**/*.spec.{ts,tsx}` for contracts across application modules, persistence, stores, or emulators. Do not mock the boundary being verified.
- Parameterized tests must include a representative row matching the referenced specification's Given / When / Then. Additional boundary-value or equivalence-class rows must preserve the same behavior and invariants.
- Do not derive cases or expected results solely from implementation details: branches, private functions, internal state shapes, mock call counts, or coverage gaps.
- Enforce static constraints, such as dependency direction and type correctness, with lint or typecheck rather than runtime tests; these checks do not require E2E IDs.
