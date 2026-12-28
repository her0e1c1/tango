import type { Preferences } from "@/entities/preference";
import { expect, open, test, callScenario } from "./fixtures";

// @case PLAYWRIGHT-SETTINGS-13 settings 13 interaction normal
test("PLAYWRIGHT-SETTINGS-13 switching the palette preserves all study settings", async ({ page }) => {
  const dark = page.getByRole("checkbox", { name: "Dark mode" });
  const before = await test.step("Given: light mode, no maximum and an interval of three seconds", async () => {
    await open(page, "settings", "palette");
    await expect(dark).not.toBeChecked();
    return callScenario<Preferences>(page, "settings", "readPreferences");
  });
  await test.step("When: Dark mode is selected", () => dark.press("Space"));
  await test.step("Then: the page changes palette and only the dark preference changes", async () => {
    await expect(dark).toBeChecked();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("0");
    await expect(page.getByRole("slider", { name: "Autoplay interval" })).toHaveValue("3");
    expect(await callScenario(page, "settings", "readPreferences")).toEqual({
      ...before,
      appearance: { ...before.appearance, darkMode: true },
    });
  });
});
for (const maximum of [2, 1, 0]) {
  for (const scheduled of [true, false]) {
    const count = maximum || (scheduled ? 3 : 4);
    // @case PLAYWRIGHT-SETTINGS-15 settings 15 interaction normal
    // @title Carry study options into the next session without changing existing progress
    test(`PLAYWRIGHT-SETTINGS-15 maximum ${maximum}, schedule ${scheduled} offers ${count} matching cards`, async ({
      page,
    }) => {
      const slider = page.getByRole("slider", { name: "Maximum cards" });
      const schedule = page.getByRole("checkbox", { name: "Respect review schedule" });
      const before =
        await test.step("Given: a session in progress and four cards tagged A, one due tomorrow, plus a card tagged only B", async () => {
          await open(page, "settings", "options", { schedule: String(scheduled) });
          return callScenario(page, "settings", "readSession");
        });
      await test.step("When: change the maximum and toggle the review schedule, then open Study Start", async () => {
        await slider.press("Home");
        for (let i = 0; i < maximum; i++) await slider.press("ArrowRight");
        await schedule.press("Space");
        await expect(slider).toHaveValue(String(maximum));
        await expect(schedule).toBeChecked({ checked: scheduled });
        await callScenario(page, "settings", "studyStart");
      });
      await test.step("Then: Start applies the limit after the tag and due filters, with zero meaning all matches, without moving the current session", async () => {
        await expect(
          page.getByRole("button", { name: `Start ${count} ${count === 1 ? "card" : "cards"}`, exact: true })
        ).toBeEnabled();
        await expect(slider).toHaveValue(String(maximum));
        await expect(schedule).toBeChecked({ checked: scheduled });
        expect(await callScenario(page, "settings", "readSession")).toEqual(before);
      });
    });
  }
}
for (const custom of [false, true]) {
  // @case PLAYWRIGHT-SETTINGS-17 settings 17 interaction normal
  // @title Migrate only the former default swipe assignments
  test(`PLAYWRIGHT-SETTINGS-17 reload ${custom ? "custom" : "legacy default"} swipe assignments`, async ({ page }) => {
    const expected =
      await test.step("Given: a user without decks has version-one preferences and a saved swipe mapping", async () => {
        await open(page, "settings", "legacy");
        const preferences = await callScenario<Preferences>(page, "settings", "readPreferences");
        const controls = custom
          ? {
              cardSwipeUp: "RateGood",
              cardSwipeDown: "RateAgain",
              cardSwipeLeft: "RateEasy",
              cardSwipeRight: "RateHard",
            }
          : {
              cardSwipeUp: "GoToNextCardMastered",
              cardSwipeDown: "GoToNextCardNotMastered",
              cardSwipeLeft: "GoToPrevCard",
              cardSwipeRight: "GoToNextCard",
            };
        const saved = {
          ...preferences,
          language: "en",
          study: { ...preferences.study, cardInterval: 13 },
          controls: { ...preferences.controls, ...controls },
        };
        await page.evaluate(
          (value) =>
            localStorage.setItem("tango-config", JSON.stringify({ version: 1, state: { preferences: value } })),
          saved
        );
        return {
          ...saved,
          controls: {
            ...saved.controls,
            ...(custom
              ? {}
              : {
                  cardSwipeUp: "RateEasy",
                  cardSwipeDown: "RateHard",
                  cardSwipeLeft: "RateAgain",
                  cardSwipeRight: "RateGood",
                }),
          },
        };
      });
    await test.step("When: Settings reloads from the browser's saved preferences", () => page.reload());
    await test.step("Then: only legacy defaults migrate to easy up, hard down, again left and good right", async () => {
      await expect(page.getByRole("slider", { name: "Autoplay interval" })).toHaveValue("13");
      expect(await callScenario(page, "settings", "readPreferences")).toEqual(expected);
    });
  });
}
