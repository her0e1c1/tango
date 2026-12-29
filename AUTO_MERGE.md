# Auto-merge policy

| Label | Behavior | Rollback | Required to merge |
| --- | --- | --- | --- |
| `low` | Same | Possible | CI |
| `mid` | Same, or change (small user impact) | Possible | CI and AI merge reviewer |
| `high` | Change (large user impact) | Possible | CI and human |
| `critical` | Any | Impossible or difficult | CI and human |

`low` and `mid` auto-merge. If several labels apply, use the highest.

## low

CI covers the change, including the coverage thresholds in `vitest.config.ts`.

- Wording fixes in documentation and comments.
- Link fixes in documentation.
- Automatic linter fixes that preserve behavior.
- New tests that preserve existing checks.
- New Storybook stories without production code changes.
- Removal of unused code.
- Refactors where the PR adds no more lines of production code than it removes.
- Dependabot patch and minor updates.
- The required version bump.

## mid

If the AI merge reviewer rejects the PR, use `high`.

- Refactors where the PR adds more lines of production code than it removes.
- Performance improvements that keep the same results.
- Minor bug fixes, such as a misaligned button or a typo on a screen.
- Small feature improvements, such as a clearer message or a new sort option.
- Dependabot major updates that keep the same behavior.

## high

- New features, such as a new screen.
- Large changes to how an existing screen works.
- Bug fixes with a large user impact, such as a fix to the order of study cards.
- Any refactor, feature, or bug fix that makes the code more complex.
- Dependabot major updates that change behavior.
- Any PR that adds a package to `package-lock.json`, including Dependabot updates.
- Any change to `AUTO_MERGE.md` or an `AGENTS.md` file. A human keeps these rules concise.

## critical

- Migration or deletion of stored data.
- Changes to the format of data saved in Firestore.
- Firestore security rule changes that widen access.
- Design or architecture changes that do not follow existing patterns.
