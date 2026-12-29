# Auto-merge policy

## Eligible changes

- Wording fixes in documentation and comments.
- Link fixes in documentation.
- Automatic linter fixes that preserve behavior.
- New tests that preserve existing checks.
- New Storybook stories without production code changes.
- Removal of unused code.
- Refactors where the PR adds no more lines of production code than it removes.
- Dependabot patch and minor updates.

## Risk labels

Assign each PR exactly one risk label. Choose the highest applicable level and reassess it after each push.

| Label | Impact and recovery | Human review |
| --- | --- | --- |
| `low` | No runtime impact, as with documentation or Storybook changes. | None. |
| `mid` | Limited impact that a revert can fully undo, as with a small refactor. | Read the PR summary after merge. |
| `high` | Significant user impact or any change outside the eligible list. | Approve before merge based on the verification evidence alone. |
| `critical` | A revert cannot undo all effects, or correctness requires human code review. | Review the code, evidence, and recovery plan before approving the merge. |

## CI and AI review

Only auto-merge PRs labeled `low` or `mid` when every change is eligible and all three conditions hold.

- All required CI checks pass on the latest commit.
- Three independent AI reviewers assess the latest commit for simplicity, correctness against the specification, and design.
- No blocking findings or unresolved review threads remain.
