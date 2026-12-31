# Contribution Guide

## Development Workflow

- Refer to [README.md](README.md#development) for initial setup and running the dev server.
- Always create a dedicated branch (or git worktree) from `origin/main` for your changes.
- Do not commit directly to `main`.
- Write comments, commit messages, PR titles, and PR descriptions in English.
- Follow Conventional Commits format (e.g., `feat:`, `fix:`, `docs:`, `refactor:`, `test:`).

## Pull Request Guidelines

Before submitting a pull request with non-documentation changes, run the local verification task:

```bash
mise run check
```

For details on running specific test suites, see [README.md](README.md#test).

When changing a documented test contract, update the test descriptions and metadata, run
`npm run generate:test-specs`, and commit the generated specifications with the test changes.
Follow the [generation workflow](README.md#generated-test-specifications) and run the affected suite
as well as `npm run lint:test-specs`.

## Issue Categorization

When opening an issue, select the appropriate type and target area using the GitHub Issue templates. Unclassified issues will be marked for triage.

## Versioning

The `version` in `package.json` follows [Semantic Versioning](https://semver.org/). Every push to `main` deploys to production, so the version is always a release version (`MAJOR.MINOR.PATCH`).

- Bump `MAJOR` for changes that break saved data, imports, or existing user workflows.
- Bump `MINOR` for new user-facing features.
- Leave the version unchanged for everything else, including fixes, refactors, tests, documentation, and CI.

The deployment sets `PATCH`: it adds the number of commits on `main` since `package.json` last changed the version. For example, the third commit after `2.3.42` deploys as `2.3.45`. Settings shows the deployed version, and `package.json` keeps the last one set by a pull request.

Raise `MAJOR` or `MINOR` by exactly one step with `npm version --no-git-tag-version <major|minor>` so `package-lock.json` stays in sync. The `Semantic Versioning` job in the `Test` workflow checks this with `npm run lint:version`.
