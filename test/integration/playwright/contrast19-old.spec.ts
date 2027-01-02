import { type Page } from "@playwright/test";
import { test, expect, open } from "./fixtures";
import { controlContrast } from "./contrast-old";
// Slowing the page's animations widens the moment in which a fading color can be read.
test.beforeEach(async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send("Animation.enable");
  await session.send("Animation.setPlaybackRate", { playbackRate: Number(process.env.DIAG_RATE) });
});
// @case PLAYWRIGHT-SETTINGS-19 settings 19 render normal
// @title Distinguish fields, sliders and switches from their surroundings
for (const dark of [false, true])
  test(`PLAYWRIGHT-SETTINGS-19 control edges and the off switch thumb stand out dark=${dark}`, async ({ page }) => {
    const language = page.getByRole("combobox", { name: "Language", exact: true });
    const slider = page.getByRole("slider", { name: "Maximum cards", exact: true });
    const overlays = page.getByRole("checkbox", { name: "Show back text swipe overlays", exact: true });
    await test.step("Given: Settings in the chosen palette with the overlay switch off", async () => {
      await open(page, "app", "settings", { dark: String(dark) });
      if (dark) await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
      await expect(overlays).not.toBeChecked();
    });
    const [select, sliderTrack, track] =
      await test.step("When: the Language select, the Maximum cards slider track and the off switch track are measured", () =>
        Promise.all([
          controlContrast(language),
          controlContrast(slider.locator("xpath=preceding-sibling::span")),
          controlContrast(overlays.locator("xpath=following-sibling::span")),
        ]));
    const running = await page.evaluate(() => document.getAnimations().length);
    console.log(`DIAG dark=${dark} running=${running} thumb=${track.thumb} edge=${track.edge}`);
    await test.step("Then: each edge and the thumb reach 3:1 against what is behind them", () => {
      expect(select.edge).toBeGreaterThanOrEqual(3);
      expect(sliderTrack.edge).toBeGreaterThanOrEqual(3);
      expect(track.edge).toBeGreaterThanOrEqual(3);
      expect(track.thumb).toBeGreaterThanOrEqual(3);
    });
  });