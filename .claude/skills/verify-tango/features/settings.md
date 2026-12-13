# Settings

Preferences such as dark mode, language, and study limits, saved in this browser.

## Sub-features

- `settings-open` shows the current preferences.
- `settings-dark-mode` toggles the theme and keeps it after reload.
- `settings-language` switches the interface language.
- `settings-study-limit` changes the maximum number of cards in a new study session.

## How to get to it (user POV)

- `Open settings` in the header, or open `/settings`.
- Dark mode also has a header button, `Switch to dark mode`.

## Driving it with Playwright

Preconditions: baseline with default preferences.

- **Open.** `await page.goto("/"); await page.getByRole("button", { name: "Open settings" }).click();` Heading `Settings` shows.
- **Study limit.** Use `ArrowRight` on the `Maximum cards` slider. The value changes from `10` to `11`.
- **Dark mode.** `await page.getByRole("checkbox", { name: "Dark mode" }).locator("xpath=parent::label").click();` The checkbox is checked and `html` has class `dark`.
- **Persist.** Reload the page. The checkbox remains checked, `html` still has class `dark`, and the slider stays at `11`.
- **Toggle back.** `await page.getByRole("checkbox", { name: "Dark mode" }).locator("xpath=parent::label").click();` `html` no longer has class `dark`.
- **Header entry.** `await page.goto("/"); await page.getByRole("button", { name: "Switch to dark mode" }).click();` `html` has class `dark`.
- **Language.** `await page.goto("/settings"); await page.getByRole("combobox", { name: "Language" }).selectOption("ja");` Check the page heading with
  `page.getByRole("heading", { level: 1, name: "設定", exact: true })`.
- **Persist language.** Reload and verify the same page heading.
- **Restore.** Select `system` in the `言語` combobox and wait for the `Settings` page heading. Press `ArrowLeft` on
  the `Maximum cards` slider and verify `10`. Click the `Dark mode` checkbox's parent label and verify that `html`
  has no `dark` class.

## Check the theme before the app starts

1. Turn on **Dark mode** in Settings.
2. On the Vite dev server, replace the app entry module with an empty module for one reload.

   ```js
   await page.route("**/src/app/main.tsx", (route) =>
     route.fulfill({ contentType: "text/javascript", body: "export {};" }),
     { times: 1 },
   );
   await page.reload();
   await expect(page.locator("html")).toHaveClass(/\bdark\b/);
   await expect(page.locator("#root")).toBeEmpty();
   ```

3. Reload again. Verify **Dark mode** is still checked, then restore the original theme.

For the rendered background color in the production build, see
[SETTINGS-07](../../../../docs/test/e2e/settings.md#settings-07).

## Scroll to advanced settings

At 1280×800, scroll the **Application shell** region to the bottom.
Verify that the **Advanced** heading is in the viewport and the document scroll height equals the viewport height.

## Check control contrast in both themes

Open Settings with **Show back text swipe overlays** unchecked. Use the
[`PLAYWRIGHT-SETTINGS-19` recipe](../../../../test/integration/playwright/app.spec.ts) to measure the **Language** select,
the **Maximum cards** slider track, and the off switch track and thumb. Each reaches a contrast ratio of at least 3:1
against its background. Toggle **Dark mode**, wait for the new colors to settle, and repeat. Restore the original theme.

## Gotchas

- Click the checkbox's parent label; the input itself is visually hidden.
- Preferences persist in the run's profile. Always finish with `Restore`; other recipes use English names.
