import { expect, test } from "./utils/fixtures";
import type { Page } from "@playwright/test";

const readPreferences = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences);

// @document e2e/settings Settings E2E | Check preference changes across navigation and reloads.
// @case SETTINGS-06 settings 4 read error empty
test("SETTINGS-06 recovers current defaults from invalid persisted preferences", async ({ fixture, page }) => {
  await test.step("Given: Settings contain an invalid persisted preferences value", async () => {
    await fixture.apply(page);
    await page.goto("/settings");
    await page.evaluate(() => {
      localStorage.setItem("tango-config", JSON.stringify({ state: { preferences: "invalid" }, version: 1 }));
    });
  });
  await test.step("When: Reload settings", async () => {
    await page.reload();
  });
  await test.step("Then: Current defaults recover the preferences screen", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Dark mode" })).not.toBeChecked();
    await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("10");
    await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue("system");
  });
});

// @case SETTINGS-07 settings 3 read normal empty
test("SETTINGS-07 saved dark mode applies before the app script loads", async ({ browserErrors, fixture, page }) => {
  await test.step("Given: Dark mode is saved and app scripts cannot load", async () => {
    await fixture.apply(page, { preferences: { appearance: { darkMode: true } } });
    browserErrors.allow(/Failed to load resource: net::ERR_FAILED .*\.js:/u);
    // Without app scripts, only what index.html applies is visible, which is the frame shown while the app starts.
    await page.route("**/*", (route) =>
      route.request().resourceType() === "script" ? route.abort() : route.fallback()
    );
  });
  await test.step("When: Open the app", async () => {
    await page.goto("/");
  });
  await test.step("Then: The page uses the dark theme", async () => {
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(17, 24, 39)");
  });
});

// @case SETTINGS-01 settings 1 write normal empty
test("SETTINGS-01 Dark mode is auto-saved across reload", async ({ fixture, page }) => {
  const { expectedDarkMode, darkMode, expectedPreferences } =
    await test.step("Given: Dark mode matches the saved appearance preference", async () => {
      const initialDarkMode = fixture.state.browser.preferences.appearance.darkMode;
      const expectedDarkMode = !initialDarkMode;
      await fixture.apply(page, { preferences: { study: { maxNumberOfCardsToLearn: 0, cardInterval: 3 } } });
      await page.goto("/settings");

      const darkMode = page.getByRole("checkbox", { name: "Dark mode" });
      await expect(darkMode).toBeChecked({ checked: initialDarkMode });
      await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("0");
      await expect(page.getByRole("slider", { name: "Autoplay interval" })).toHaveValue("3");
      const preferences = await readPreferences(page);
      const expectedPreferences = {
        ...preferences,
        appearance: { ...preferences.appearance, darkMode: expectedDarkMode },
      };
      return { expectedDarkMode, darkMode, expectedPreferences };
    });
  await test.step("When: Toggle dark mode", async () => {
    await darkMode.locator("xpath=parent::label").click();
  });
  await test.step("Then: The changed appearance preference saves automatically", async () => {
    await expect(darkMode).toBeChecked({ checked: expectedDarkMode });
    await expect
      .poll(() =>
        page.evaluate(
          () => JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences?.appearance?.darkMode
        )
      )
      .toBe(expectedDarkMode);
    await expect.poll(() => readPreferences(page)).toEqual(expectedPreferences);
  });
  await test.step("When: Reload settings", async () => {
    await page.reload();
  });
  await test.step("Then: The checkbox and page theme restore the saved mode", async () => {
    await expect(darkMode).toBeChecked({ checked: expectedDarkMode });
    await expect(page.locator("html")).toHaveClass(expectedDarkMode ? /dark/ : /^(?!.*\bdark\b).*$/);
    await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("0");
    await expect(page.getByRole("slider", { name: "Autoplay interval" })).toHaveValue("3");
    expect(await readPreferences(page)).toEqual(expectedPreferences);
  });
});

// @case SETTINGS-08 settings 5 write normal empty
test("SETTINGS-08 Browser theme color follows the Tango theme instead of the system theme", async ({
  fixture,
  page,
}) => {
  // Browsers use the first tag whose media query matches the system theme.
  const themeColor = () =>
    page.evaluate(
      () =>
        Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')).find(
          ({ media }) => matchMedia(media).matches
        )?.content
    );
  await test.step("Given: Tango and the system use their light themes", async () => {
    await page.emulateMedia({ colorScheme: "light" });
    await fixture.apply(page, { preferences: { appearance: { darkMode: false } } });
    await page.goto("/settings");
    await expect(page.getByRole("checkbox", { name: "Dark mode" })).not.toBeChecked();
    await expect.poll(themeColor).toBe("#f7f8fa");
  });
  await test.step("When: Switch Tango to dark mode", async () => {
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
  });
  await test.step("Then: The browser theme color is dark", async () => {
    await expect.poll(themeColor).toBe("#111827");
  });
  await test.step("When: Reload settings", async () => {
    await page.reload();
  });
  await test.step("Then: The browser theme color is still dark", async () => {
    await expect(page.getByRole("checkbox", { name: "Dark mode" })).toBeChecked();
    await expect.poll(themeColor).toBe("#111827");
  });
  await test.step("When: The system becomes dark and Tango returns to light mode", async () => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.getByRole("button", { name: "Switch to light mode" }).click();
  });
  await test.step("Then: The browser theme color is light", async () => {
    await expect.poll(themeColor).toBe("#f7f8fa");
  });
});

// @case SETTINGS-04 settings 2 write normal empty
test("SETTINGS-04 Explicit Japanese language is auto-saved across reload", async ({ fixture, page }) => {
  const { language } = await test.step("Given: Settings initially use English", async () => {
    await fixture.apply(page);
    await page.goto("/settings");

    const language = page.getByRole("combobox", { name: "Language" });
    await expect(language).toHaveValue("en");
    return { language };
  });
  await test.step("When: Choose explicit Japanese", async () => {
    await language.selectOption("ja");
  });
  const { japaneseLanguage } =
    await test.step("Then: The interface and saved language switch to Japanese", async () => {
      const japaneseLanguage = page.getByRole("combobox", { name: "言語" });
      await expect(page.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
      await expect(japaneseLanguage).toHaveValue("ja");
      await expect(page.locator("html")).toHaveAttribute("lang", "ja");
      await expect
        .poll(() =>
          page.evaluate(() => JSON.parse(localStorage.getItem("tango-config") ?? "{}").state?.preferences?.language)
        )
        .toBe("ja");
      return { japaneseLanguage };
    });
  await test.step("When: Reload settings", async () => {
    await page.reload();
  });
  await test.step("Then: Japanese remains the saved interface language", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
    await expect(japaneseLanguage).toHaveValue("ja");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });
  await test.step("When: Return to the deck list", async () => {
    await page.goto("/");
  });
  await test.step("Then: The deck list is translated", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "デッキ" })).toBeVisible();
  });
  await test.step("When: Open the Add menu", async () => {
    await page.getByRole("button", { name: "追加", exact: true }).click();
  });
  await test.step("Then: Deck creation is translated", async () => {
    await expect(page.getByRole("menuitem", { name: "デッキを作成" })).toBeVisible();
  });
});
