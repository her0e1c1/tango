# Auto-merge policy

| Label | Change | Required to merge |
| --- | --- | --- |
| `low` | Listed below | CI |
| `mid` | Behavior stays the same, or a minor bug fix | CI and AI merge reviewer |
| `high` | Behavior changes | CI and human |
| `critical` | A revert cannot undo it | CI and human |

Only `low` and `mid` auto-merge. If a PR mixes changes, use the highest label. If the AI merge reviewer rejects a `mid` PR, relabel it `high`.

## Low-risk changes

CI covers these changes, including the coverage thresholds in `vitest.config.ts`.

- Wording fixes in documentation and comments.
- Link fixes in documentation.
- Automatic linter fixes that preserve behavior.
- New tests that preserve existing checks.
- New Storybook stories without production code changes.
- Removal of unused code.
- Refactors where the PR adds no more lines of production code than it removes.
- Dependabot patch and minor updates.
- The required version bump.
