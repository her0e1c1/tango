# Settings

Preferences such as dark mode, language, and study limits, saved in this browser.

## Sub-features

- `settings-open` shows the current preferences.
- `settings-dark-mode` toggles the theme and keeps it after reload.
- `settings-language` switches the interface language.

## How to get to it (user POV)

- `Open settings` in the header, or open `/settings`.
- Dark mode also has a header button, `Switch to dark mode`.

## Driving it with Playwright

Preconditions: baseline with default preferences.

- **Open.** `await page.goto("/"); await page.getByRole("button", { name: "Open settings" }).click();` Heading `Settings` shows.
- **Dark mode.** `await page.getByRole("checkbox", { name: "Dark mode" }).locator("xpath=parent::label").click();` The checkbox is checked and `html` has class `dark`.
- **Persist.** `await page.reload();` Both remain.
- **Header entry.** Toggle back with the checkbox, then `await page.goto("/"); await page.getByRole("button", { name: "Switch to dark mode" }).click();` `html` has class `dark`.
- **Language.** `await page.goto("/settings"); await page.getByRole("combobox", { name: "Language" }).selectOption("ja");` The heading reads `設定`.
- **Restore.** `await page.getByRole("combobox", { name: "言語" }).selectOption("en"); await page.getByRole("checkbox", { name: "Dark mode" }).locator("xpath=parent::label").click();` The heading reads `Settings` and `html` no longer has class `dark`.

## Gotchas

- Click the checkbox's parent label; the input itself is visually hidden.
- Preferences persist in the run's profile. Always finish with `Restore`; other recipes use English names.
