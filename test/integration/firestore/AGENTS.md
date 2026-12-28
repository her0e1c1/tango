# Firestore Integration Test Instructions

- Maintain Firestore contracts in test titles, English phase comments, and adjacent `@document` / `@case` metadata. Follow [the generation workflow](../../../README.md#generated-test-specifications) and generate `docs/test/integration/firestore/` with `npm run generate:test-specs`.
- Follow the [Security Rules common prerequisites](../../../docs/test/integration/firestore/AGENTS.md#security-rules-common-prerequisites) for Rules setup and authentication contexts.
- Tests under `test/integration/firestore/` must cover every documented test case.
- Each documented case ID must correspond to exactly one test definition (`it` or `it.each`), and each test definition must correspond to exactly one documented case ID. Do not duplicate an ID across definitions or combine multiple case IDs in one definition.
- Each `it` or `it.each` title must include its documented `FIRESTORE-<UPPERCASE-SPEC-FILENAME>-<NN>` ID. Follow `docs/test/integration/firestore/AGENTS.md` for the filename prefix and sequential numbering; do not allocate a separate sequence in test files.
- For `it.each`, the definition, not each generated row, is the one-to-one mapping unit. Rows may share its ID only when every authentication, input, and expected-result combination is documented for that case.
- Every test case must have metadata that generates its contract under `docs/test/integration/firestore/`.
- When adding a test, including regressions, describe and implement its complete contract, add the metadata, regenerate its specification, and run the affected Firestore test.
- When changing or removing a case, update its test descriptions and metadata and regenerate the specification in the same change. Keep case IDs, existing anchors, input matrices, and related links consistent.
- Run `npm run lint:test-specs` to verify generated files and references. It reads test definitions without executing Firestore tests and cannot establish persistence, authorization, or test success.
- Setup, cleanup, helpers, and other supporting code are not test cases and do not need one-to-one mappings.
- The case list in each specification refers to its case definitions; it does not define additional cases. Separately listed unverified expectations must not be counted as covered test cases.
