---
name: verify-tango
description: Launch and drive the real Tango web app (React flashcard PWA) in an isolated Chromium against local Firebase emulators and capture proof. Use to verify that a UI change or bug fix works for a user, reproduce a UI bug, or take screenshots of decks, cards, study, import, settings, or account screens.
---

# Verify Tango

The primary surface is the web UI. `sample/` (a Python data generator) is not covered; use `mise run test-sample`.
This skill is for driving the app and proving behavior. It does not replace `mise run check` or `mise run e2e`.

Read [the feature map](features/README.md) before driving, then follow the matching feature file.
Run every command from the repository root.

## Launch

Needs Docker running, and `mise`.

```bash
.claude/skills/verify-tango/scripts/control.sh launch
```

It starts from empty data: no migrations or manual seeding, and the app bootstraps its own `Sample Deck`.
It prints `RUN_ID=...`, installs dependencies, builds `sample/build/output.json`, starts Firestore and Auth emulators
in a compose project of this run's own, starts `vite dev` on the host, and finishes by running `doctor`. Ready means the
three `OK` lines. The first launch builds Docker images and takes several minutes.

Each run gets its own ports, containers, volumes, and browser profile, so runs can execute side by side. Never drive an
instance you did not launch, including one from `mise run dev` on port 5173.

Run state and evidence live in `~/.cache/tango-verify/<run-id>/` (override the parent with `TANGO_VERIFY_HOME`).

Tear down with [Cleanup](#cleanup).

## Helpers

```bash
.claude/skills/verify-tango/scripts/control.sh launch
.claude/skills/verify-tango/scripts/control.sh doctor <run-id>
.claude/skills/verify-tango/scripts/control.sh drive <run-id> /absolute/path/to/scenario.mjs
.claude/skills/verify-tango/scripts/control.sh cleanup <run-id>
```

`scripts/drive.mjs` is the Playwright runner behind `drive`; do not run it directly.

## Doctor

Read-only. Run it first whenever anything looks off.

```bash
.claude/skills/verify-tango/scripts/control.sh doctor <run-id>
```

It checks that the Vite process and port belong to this run and this checkout, both emulators answer, and the served app
points at project `demo-tango` on this run's ports. It also prints the checkout's HEAD and changed-file count.

## Drive

Write a scenario outside the repository (a scratch directory) and run it with Playwright:

```js
export default async ({ page, expect, step, listDocuments }) => {
  await step("open decks", async () => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Decks" })).toBeVisible();
  });
};
```

```bash
.claude/skills/verify-tango/scripts/control.sh drive <run-id> /absolute/path/to/scenario.mjs
```

- `page` is a normal Playwright page with the run's `baseURL`, locale `en-US`, viewport 1280x800.
- `step(label, action)` runs the action, then saves a screenshot and an ARIA snapshot.
- `listDocuments(collection)` reads `deck`, `card`, `studySession`, or `studyAnswer` from the emulator.
- The run fails on any thrown assertion, application console error, page error, or Firestore falling back to memory
  cache (the list would look empty and nothing would persist).
- The browser profile persists across drives in one run, so anonymous data carries over. Use unique names such as
  `` `Verify ${Date.now()}` ``; emulator data also accumulates until cleanup.
- `HEADED=1` shows the window. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=<executable>` uses another installed Chromium.

Use roles and accessible names. `test/e2e/*.spec.ts` is the best source for handles not listed in the feature map.

### Sign in with the emulator Google account

A fresh profile is anonymous: data stays in the browser and never reaches the emulator. To verify server persistence,
sign in first. No real Google account is involved.

```js
await page.goto("/account");
const [popup] = await Promise.all([
  page.waitForEvent("popup"),
  page.getByRole("button", { name: "Sign in with Google", exact: true }).click(),
]);
await popup.waitForFunction(() => typeof Reflect.get(window, "validateForm") === "function");
await popup.getByRole("button", { name: "Add new account" }).click();
await popup.locator("#email-input").fill(`verify-${Date.now()}@example.test`);
await popup.locator("#display-name-input").fill("Verify User");
await Promise.all([popup.waitForEvent("close"), popup.getByRole("button", { name: /Sign in with Google\.com/ }).click()]);
await expect(page.getByText("Signed in with Google")).toBeVisible();
```

Linking keeps the anonymous UID, and the profile stays signed in for later drives in the same run.

## Evidence

Each drive writes `~/.cache/tango-verify/<run-id>/evidence/<scenario>-<timestamp>/` with `NN-<step>.png`,
`NN-<step>.aria.yml` (includes the URL), `log.txt`, a copy of the scenario, `trace.zip`, and `report.html`.
`report.html` is the human-facing result: one self-contained page with the verdict, commit, failure and browser errors,
the scenario, and each step's URL and screenshot. Look at it before claiming success, and hand it to the user. Name each
step after what it proves (`card saved after reload`), not the action (`click save`), so the report reads as claims.

Proof standards:

- Exercise the real user path. Do not seed `localStorage`, call application modules, or write to the emulator to reach
  the state under test. `test/e2e/utils/fixtures.ts` fakes authentication and is not proof of the real flow.
- Capture the action and the resulting state, and reload before claiming something persisted.
- Verify side effects: signed in, the expected documents appear in `listDocuments`; anonymous, none appear.
- Emulator results do not prove behavior against production Firebase, real Google sign-in, or a production build
  (PWA service worker and offline app shell). Use `mise run e2e` for the production bundle.

### Post the proof on the pull request

When a pull request claims a result from a drive, post that drive's proof on it as one comment.

1. Push, then drive with no local changes. Post only a drive whose `log.txt` shows `PASS` and a `SOURCE` line with
   `changed_files=0`. Its `head` must be the start of the SHA that `gh pr view <pr> --json headRefOid --jq .headRefOid`
   prints.
2. Write `pr-comment.md` in the `EVIDENCE` directory that `drive` printed. Follow each claim with the screenshot that
   proves it:

   ````markdown
   Verified at <head from log.txt> with verify-tango.

   <claim>

   ![<what the screenshot shows>](NN-<step>.png)

   <details><summary>Scenario</summary>

   ```js
   <contents of scenario.mjs>
   ```

   </details>
   ````

3. Post the file with one `--attach` for each screenshot that it references:

   ```bash
   gh pr comment <pr> --body-file <EVIDENCE>/pr-comment.md --attach <EVIDENCE>/NN-<step>.png
   ```

4. Keep the `## Verification` table for every pull request. Stop here for `risk:low`, `risk:mid`, or an unclassified pull
   request. Continue only when the pull request has a `risk:high` or `risk:critical` label.
5. Launch and drive a worktree of the merge base too. Attach the screenshots that prove the main claim to the pull request
   body, because CI does not read comments. In a copy of the body, reference the merge base's screenshot under
   `### Before` and the pull request head's under `### After`, in `## Verification`:

   ```bash
   gh pr edit <pr> --body-file <body.md> --attach <BASE_EVIDENCE>/NN-<step>.png --attach <EVIDENCE>/NN-<step>.png
   ```

6. Put the same pairs side by side on one page with a caption, Before, and After per claim.
   Publish it as the `beforeAfter.html` PR artifact, together with the drive's report as
   `evidence.html`. CI requires both, with at least one pair:

   ```bash
   node .claude/skills/verify-tango/scripts/before-after.mjs <EVIDENCE>/beforeAfter.html \
     '<claim>' <BASE_EVIDENCE>/NN-<step>.png <EVIDENCE>/NN-<step>.png
   gh pr-artifact publish <pr> '<EVIDENCE>/report.html#evidence.html' <EVIDENCE>/beforeAfter.html
   ```

Rerun that publish command after each push; CI ignores artifacts published for an earlier head.

## Cleanup

```bash
.claude/skills/verify-tango/scripts/control.sh cleanup <run-id>
```

Stops only this run's Vite process, removes its compose project and volumes, and deletes the browser profile. Evidence
and `vite.log` stay under `evidence/`. Run it after failures too. `.env`, `node_modules`, and `sample/build` are ordinary
development files and stay.

## Gotchas

- `mise` commands may try to install `gcloud` and fail on macOS. The scripts set `MISE_DISABLE_TOOLS=gcloud`.
- If Chromium is reported missing, install it once with `npx playwright install chromium` (a download; get approval),
  or point `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` at an installed build.
- The `tango-dev` image tag is shared by all checkouts; each launch rebuilds it from this one.
