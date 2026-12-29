# Auto-merge policy

Auto-merge only after all required checks pass on the latest commit and all review threads are resolved.

## Refactoring

**If a refactoring adds even one net line of production code, a human must approve the latest commit before merging.**

Count lines added minus lines deleted across all production files in the PR diff from the merge base with `main`.
Exclude tests, Storybook stories, generated files, and lockfiles.
