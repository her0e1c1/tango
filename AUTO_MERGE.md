<!-- markdownlint-configure-file { "MD041": { "allow_preamble": true } } -->

Assign each PR exactly one risk label. Choose the highest applicable level and reassess it after each push.

Only `low` and `mid` PRs can auto-merge. Every change must be on one of those lists, and all three conditions must hold.

- All required CI checks pass on the latest commit.
- Three independent AI reviewers assess the latest commit for simplicity, correctness against the specification, and design.
- No blocking findings or unresolved review threads remain.

# [low]

**Auto-merge without human review.** These changes have no runtime impact.

- Wording fixes in documentation and comments.
- Link fixes in documentation.
- Automatic linter fixes that preserve behavior.
- New tests that preserve existing checks.
- New Storybook stories without production code changes.

# [mid]

**Auto-merge once CI and AI review pass. No human review is required.**
These changes have limited impact that a revert can fully undo.

- Removal of unused code.
- Refactors where the PR adds no more lines of production code than it removes.
- Dependabot patch and minor updates.

# [high]

**A human must approve the PR before merge. Verification evidence is sufficient.**
Use this label for significant user impact or any change outside the `low` and `mid` lists.

# [critical]

**A human must review the code, evidence, and recovery plan before approving the merge.**
Use this label when a revert cannot undo all effects or correctness requires human code review.
