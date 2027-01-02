import type { Preferences } from "@/entities/preference";
import type { Locator } from "@playwright/test";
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
// @case PLAYWRIGHT-SETTINGS-20 settings 20 interaction normal
test("PLAYWRIGHT-SETTINGS-20 hides or keeps the answer on the next card as last chosen", async ({ page }) => {
  const hideAnswer = page.getByRole("checkbox", { name: "Hide answer on the next card", exact: true });
  const answer = page.getByRole("region", { name: "Study answer", exact: true });
  const rateFirstCardWithItsAnswerOpen = async () => {
    await page.goto("/deck/contract-deck/study");
    await page.getByRole("button", { name: "Show answer", exact: true }).click();
    await expect(answer).toContainText("Hola");
    await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
  };
  await test.step("Given: standard preferences and a study session on its first card", async () => {
    await open(page, "settings", "saved-study");
    await expect(hideAnswer).toBeChecked();
  });
  await test.step("When: the setting is turned off and Settings reloads", async () => {
    await hideAnswer.press("Space");
    await expect(hideAnswer).not.toBeChecked();
    await page.reload();
  });
  await test.step("Then: the setting is still off", async () => {
    await expect(hideAnswer).not.toBeChecked();
  });
  await test.step("When: the first card is rated with its answer open", rateFirstCardWithItsAnswerOpen);
  await test.step("Then: the second card opens with its answer", async () => {
    await expect(answer).toContainText("Second answer");
  });
  await test.step("When: the setting is turned on again and Settings reloads", async () => {
    await page.goto("/settings");
    await hideAnswer.press("Space");
    await expect(hideAnswer).toBeChecked();
    await page.reload();
  });
  await test.step("Then: the setting is still on", async () => {
    await expect(hideAnswer).toBeChecked();
  });
  await test.step("When: the first card is rated with its answer open again", rateFirstCardWithItsAnswerOpen);
  await test.step("Then: the second card opens on its question", async () => {
    await expect(page.getByRole("button", { name: "Second", exact: true })).toBeVisible();
    await expect(answer).toHaveCount(0);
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
// @case PLAYWRIGHT-SETTINGS-21 settings 21 interaction normal
test("PLAYWRIGHT-SETTINGS-21 settings changed in two open tabs are all kept", async ({ page, context }) => {
  const other = await test.step("Given: Settings is open in two tabs", async () => {
    await open(page, "settings", "legacy");
    const tab = await context.newPage();
    await open(tab, "settings", "legacy");
    await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("10");
    await expect(tab.getByRole("slider", { name: "Maximum cards" })).toHaveValue("10");
    return tab;
  });
  await test.step("When: the first tab limits new sessions to 20 cards", () =>
    page.getByRole("slider", { name: "Maximum cards" }).fill("20"));
  await test.step("Then: the second tab shows the new limit", async () => {
    await expect(other.getByRole("slider", { name: "Maximum cards" })).toHaveValue("20");
  });
  await test.step("When: the second tab selects Dark mode", () =>
    other.getByRole("checkbox", { name: "Dark mode" }).press("Space"));
  await test.step("Then: the first tab becomes dark", async () => {
    await expect(page.getByRole("checkbox", { name: "Dark mode" })).toBeChecked();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  });
  await test.step("When: the first tab reloads", () => page.reload());
  await test.step("Then: both changes are still set", async () => {
    await expect(page.getByRole("slider", { name: "Maximum cards" })).toHaveValue("20");
    await expect(page.getByRole("checkbox", { name: "Dark mode" })).toBeChecked();
  });
});

test.describe("on a touch phone", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  // @case PLAYWRIGHT-SETTINGS-23 settings 23 interaction normal
  // @title Keep a slider value while scrolling from it with a finger
  test("PLAYWRIGHT-SETTINGS-23 scrolling from a slider keeps its value and a sideways drag changes it", async ({
    page,
  }) => {
    const slider = page.getByRole("slider", { name: "Maximum cards" });
    const shell = page.getByRole("region", { name: "Application shell" });
    const scrollTop = () => shell.evaluate((element) => element.scrollTop);
    // Drags one finger in small steps from a point at the given share of the slider's width.
    const drag = async (share: number, distance: { x: number; y: number }) => {
      const box = (await slider.boundingBox())!;
      const start = { x: box.x + box.width * share, y: box.y + box.height / 2 };
      const session = await page.context().newCDPSession(page);
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
      for (let step = 1; step <= 10; step++) {
        const point = { x: start.x + (distance.x * step) / 10, y: start.y + (distance.y * step) / 10 };
        await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
      }
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await session.detach();
    };
    const before =
      await test.step("Given: Settings shows a maximum of 10 cards in the middle of the screen", async () => {
        await open(page, "settings", "legacy");
        await slider.evaluate((element) => element.scrollIntoView({ block: "center" }));
        await expect(slider).toHaveValue("10");
        return scrollTop();
      });
    await test.step("When: a finger on the right side of the slider moves straight down", () =>
      drag(0.8, { x: 0, y: 200 }));
    await test.step("Then: the page scrolls and the maximum stays 10", async () => {
      await expect.poll(scrollTop).toBeLessThan(before);
      await expect(slider).toHaveValue("10");
      await expect(slider).toHaveAttribute("aria-valuetext", "10 cards");
    });
    await test.step("When: the page is reloaded", () => page.reload());
    await test.step("Then: the saved maximum is still 10", () => expect(slider).toHaveValue("10"));
    await test.step("When: a finger moves sideways along the slider", async () => {
      await slider.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await drag(0.2, { x: 150, y: 0 });
    });
    await test.step("Then: the maximum follows the finger", () =>
      expect.poll(() => slider.evaluate((element: HTMLInputElement) => element.valueAsNumber)).toBeGreaterThan(50));
  });
});

for (const viewport of [
  { width: 360, height: 640 },
  { width: 1000, height: 800 },
]) {
  // @case PLAYWRIGHT-SETTINGS-22 settings 22 interaction normal
  // @title Keep every focused control below the fixed header
  test(`PLAYWRIGHT-SETTINGS-22 keeps focused controls below the header at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    const language = page.getByRole("combobox", { name: "Language", exact: true });
    const advanced = page.locator("summary").filter({ hasText: "Advanced" });
    // Presses the key until it reaches the last control and returns the controls that the header covered on the way.
    const walk = async (key: string, last: Locator) => {
      const covered: string[] = [];
      for (let presses = 0; presses < 40; presses++) {
        await page.keyboard.press(key);
        const focused = await page.evaluate(() => {
          const control = document.activeElement!;
          // A switch shows its focus on the track beside its visually hidden checkbox.
          const shown = control.matches("input[type='checkbox']") ? control.nextElementSibling! : control;
          const headerBottom = document.querySelector("header")!.getBoundingClientRect().bottom;
          return { name: control.id, covered: shown.getBoundingClientRect().top < headerBottom };
        });
        if (focused.covered) covered.push(focused.name);
        if (await last.evaluate((element) => element === document.activeElement)) break;
      }
      await expect(last).toBeFocused();
      return covered;
    };
    await test.step("Given: the Settings page is open with the language focused", async () => {
      await page.setViewportSize(viewport);
      await open(page, "settings", "options");
      await language.focus();
    });
    const down = await test.step("When: Tab moves down to Advanced", () => walk("Tab", advanced));
    await test.step("Then: the header covered no focused control", () => expect(down).toEqual([]));
    const up = await test.step("When: Shift+Tab moves back up to the language", () => walk("Shift+Tab", language));
    await test.step("Then: the header covered no focused control on the way back", () => expect(up).toEqual([]));
  });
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
