# E2E Test Instructions

- Group setup, actions, and expected-result assertions in standard `await test.step(...)` blocks named `Given: ...`, `When: ...`, and `Then: ...`. Use concise English scenario names and preserve execution order when actions and assertions repeat.
- Put precondition assertions in Given. Make fixture and helper roles clear from the surrounding steps and reuse existing step and helper boundaries. Do not add redundant wrappers, empty phases, or deep nesting.
- Return values needed by later steps and receive them through destructuring. Do not add outer mutable state, definite assignment assertions, or casts. Remove duplicate phase comments while keeping explanations of non-obvious intent and constraints.
- When only grouping existing code into steps, preserve actions, assertions, inputs, expected values, test names and case IDs, fixtures, selectors, timeouts, retries, and skip/TODO status.

- Pair `test/e2e/<name>.spec.ts` and `docs/test/e2e/<name>.md` one-to-one, using the same basename.
- Each Playwright test, including each generated parameterized test, must reference exactly one case ID defined in its paired specification. Do not share a case ID across tests or reference multiple case IDs in one test.
- Preserve fixture IDs when moving tests. Helpers, fixtures, `AGENTS.md`, and `README.md` are excluded from file pairing.

- Maintain E2E contracts in the test titles, English `test.step` descriptions, and adjacent `@document` / `@case` metadata. Follow [the generation workflow](../../README.md#generated-test-specifications) and regenerate `docs/test/e2e/**` with `npm run generate:test-specs`.
- Each generated specification case must correspond to exactly one active Playwright test under `test/e2e/**`, establishing a one-to-one mapping between specification cases and tests.
- Begin each Playwright test name with its specification case ID followed by a space. The matching `@case` metadata selects its existing fixture basename and category.
- Order test cases as `read` then `write` (`create`, `update`, `delete`).
- Order successful scenarios before error scenarios.
- Follow `docs/test/e2e/AGENTS.md` for specification ID prefixes and number formats. Reuse the documented stable IDs regardless of specification order; do not assign separate sequential numbers in Playwright files.
- Implement and execute every case included in generated specifications. Do not substitute empty, skipped, or TODO tests for a complete contract.
- Run `npm run lint:test-specs` to check generated files, metadata, ID references, and the E2E one-to-one mapping. It lists test definitions without executing test bodies or browsers. Review assertions and run E2E to verify the behavior.
- Every E2E test case must have metadata that generates its case in the paired specification.
- For regressions, describe and implement the full contract in the test, update its metadata, regenerate the specification, and run the affected E2E case.
- When changing or deleting a case, change its test and metadata and regenerate its specification in the same change.
- Supporting code such as fixtures, helpers, and type declarations does not need a one-to-one mapping to specification cases.
