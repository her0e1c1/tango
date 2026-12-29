<!-- markdownlint-configure-file { "MD041": { "allow_preamble": true } } -->

Assign each PR exactly one risk label. Choose the highest applicable level and reassess it after each push.

| Label | Required before merge |
| --- | --- |
| `low` | CI |
| `mid` | CI and AI review |
| `high` | CI and human approval |
| `critical` | CI and human approval |

- **CI.** All required checks pass on the latest commit.
- **AI review.** Three independent AI reviewers assess the latest commit for simplicity, correctness against the specification, and design. No blocking findings or unresolved review threads remain.
- **Human approval.** A human approves the PR.

Only `low` and `mid` PRs can auto-merge. Every change in the PR must be on one of their lists, except the required version bump.

# [low]

CI is enough to verify these changes. It enforces the unit test coverage thresholds in `vitest.config.ts`.

- Wording fixes in documentation and comments.
- Link fixes in documentation.
- Automatic linter fixes that preserve behavior.
- New tests that preserve existing checks.
- New Storybook stories without production code changes.
- Removal of unused code.
- Refactors where the PR adds no more lines of production code than it removes.
- Dependabot patch and minor updates.

# [mid]

These changes have limited impact that a revert can fully undo.

- Refactors where the PR adds more lines of production code than it removes.

# [high]

Use this label for any other low-risk change that a revert can fully undo.

# [critical]

Use this label when the change is high risk or has a large impact. Examples are changes that affect many users or stored data, and changes whose effects a revert cannot fully undo.
