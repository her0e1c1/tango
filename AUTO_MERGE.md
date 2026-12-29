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

## CI and AI review

Auto-merge an eligible PR once it meets all three conditions.

- All required CI checks pass on the latest commit.
- Three independent AI reviewers assess the latest commit for simplicity, correctness against the specification, and design.
- No blocking findings or unresolved review threads remain.
