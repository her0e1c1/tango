# Auto-merge policy

| Label | Behavior | Rollback | Required to merge |
| --- | --- | --- | --- |
| `risk:low` | Same | Possible | CI |
| `risk:mid` | Same, or change (small user impact) | Possible | CI and AI merge reviewer |
| `risk:high` | Change (large user impact) | Possible | CI and human |
| `risk:critical` | Any | Impossible or difficult | CI and human |

`risk:low` and `risk:mid` auto-merge. If several labels apply, use the highest.

Two workflows apply this policy when CI passes on a PR that is not a draft. `dependabot-auto-merge.yml` handles Dependabot patch and minor updates that add no package. `auto-merge.yml` handles every other PR. A merge to `main` deploys to production, so keep a PR as a draft until it is ready to merge.

- Fixed rules label those Dependabot updates `risk:low`, and also PRs that only change documentation or add tests or stories. They merge after CI, without an AI review.
- The AI merge reviewer, Claude with `/pstack:poteto-mode`, reviews every other PR and chooses its label. A PR that it does not approve becomes at least `risk:high`.
- A comment on the PR gives the label and the reasons.
- `auto-merge.yml` itself enforces `risk:high` for removed test files, added packages, and, except for Dependabot, changed `package.json` scripts or files outside its safe list.
- `risk:high` and `risk:critical` stay until a human removes them.
- The `Auto-merge` status on the PR says why it did not merge. After you fix the cause without a push, such as a resolved review thread or a removed label, re-run the workflow run that the status links to.
- The reviewer uses a Claude subscription token. Run `mise run setup-claude` to create or replace it.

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
