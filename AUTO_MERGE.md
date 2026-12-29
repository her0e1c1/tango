# Auto-merge policy

| Label | Behavior | Rollback | Required to merge |
| --- | --- | --- | --- |
| `risk:low` | Same | Possible | CI |
| `risk:mid` | Same, or change (small user impact) | Possible | CI and AI merge reviewer |
| `risk:high` | Change (large user impact) | Possible | CI and human |
| `risk:critical` | Any | Impossible or difficult | CI and human |

`risk:low` and `risk:mid` auto-merge. If several labels apply, use the highest.

`.github/workflows/auto-merge.yml` applies this policy when CI passes on a PR that is not a draft:

- The AI merge reviewer chooses the label and reviews the change. A comment on the PR gives its reasons.
- A PR that the AI merge reviewer does not approve becomes at least `risk:high`, even if its label would be `risk:low`.
- The workflow raises the label to `risk:high` when a PR removes a test file or adds a package. It does the same when a PR changes the `package.json` scripts or a file outside the paths that the workflow lists as safe. Only the package and test rules apply to Dependabot.
- `risk:high` and `risk:critical` stay until a human removes them. The workflow does not review the PR again before that.

A merge to `main` deploys to production. Keep a PR as a draft until it is ready to merge.

## risk:low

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

## risk:mid

If the AI merge reviewer rejects the PR, use `risk:high`.

- Refactors where the PR adds more lines of production code than it removes.
- Performance improvements that keep the same results.
- Minor bug fixes, such as a misaligned button or a typo on a screen.
- Small feature improvements, such as a clearer message or a new sort option.
- Dependabot major updates that keep the same behavior.

## risk:high

- New features, such as a new screen.
- Large changes to how an existing screen works.
- Bug fixes with a large user impact, such as a fix to the order of study cards.
- Any refactor, feature, or bug fix that makes the code more complex.
- Dependabot major updates that change behavior.
- Any PR that adds a package to `package-lock.json`, including Dependabot updates.
- Changes to CI workflows, coverage thresholds, or lint and test configuration, except Dependabot updates.
- Removal or weakening of existing tests.
- Other Firestore security rule changes.
- Any change to `AUTO_MERGE.md` or an `AGENTS.md` file. A human keeps these rules concise.

## risk:critical

- Migration or deletion of stored data.
- Changes to the format of data saved in Firestore.
- Firestore security rule changes that widen access.
- Design or architecture changes that do not follow existing patterns.
