# Auto-merge policy

| Label | Required to merge |
| --- | --- |
| `low` | CI |
| `mid` | CI and AI merge reviewer |
| `high` | CI and human |
| `critical` | CI and human |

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

Behavior stays the same, or the change is a minor bug fix. If the AI merge reviewer rejects it, use `high`.

- Refactors where the PR adds more lines of production code than it removes.
- Performance improvements that keep the same results.
- Minor bug fixes, such as a misaligned button or a typo on a screen.

## high

Behavior changes, and a revert can undo it.

- New features.
- Changes to how an existing screen works.
- Bug fixes that are not minor, such as a fix to the order of study cards.
- Dependabot major updates.

## critical

A revert cannot undo the change.

- Migration or deletion of stored data.
- Changes to the format of data saved in Firestore.
- Firestore security rule changes that widen access.
