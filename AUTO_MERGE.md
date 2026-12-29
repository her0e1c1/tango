<!-- markdownlint-configure-file { "MD041": { "allow_preamble": true } } -->

Assign each PR exactly one label based on its risk. If its changes fall under several labels, use the highest one. Reassess the label after each push.

| Risk | Label |
| --- | --- |
| A revert can fully undo the change, and app behavior stays the same. | `low` if the change is on the `low` list, otherwise `mid` |
| A revert can fully undo the change, but app behavior changes. | `mid` for a minor bug fix, otherwise `high` |
| A revert cannot fully undo the change. | `critical` |

Every PR needs all required CI checks to pass on the latest commit. Only `low` and `mid` PRs can auto-merge. The required version bump does not affect the label.

# [low]

**CI is enough.** It enforces the unit test coverage thresholds in `vitest.config.ts`.

- Wording fixes in documentation and comments.
- Link fixes in documentation.
- Automatic linter fixes that preserve behavior.
- New tests that preserve existing checks.
- New Storybook stories without production code changes.
- Removal of unused code.
- Refactors where the PR adds no more lines of production code than it removes.
- Dependabot patch and minor updates.

# [mid]

**The AI merge reviewer must approve the latest commit.** If it does not approve, use `high`.

- Minor bug fixes.
- Refactors where the PR adds more lines of production code than it removes.
- Other changes that preserve app behavior and are not on the `low` list.

# [high]

**A human must approve the PR.** Examples are new features and bug fixes that are not minor.

# [critical]

**A human must approve the PR.** Examples are changes that migrate or delete stored data.
