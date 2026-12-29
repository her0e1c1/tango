import { callScenario, expect, open, test } from "./fixtures";

for (const language of ["en", "ja"])
  for (const width of [375, 1280])
    for (const dark of [false, true])
      for (const schedule of [false, true]) {
        test(`PLAYWRIGHT-CARD-VIEW-08 rated memory shows both chart ranges at ${width}px ${language} dark=${dark} schedule=${schedule}`, async ({
          page,
        }) => {
          await test.step("Given: an anonymously owned rated card at its fixed last review time", async () => {
            await page.setViewportSize({ width, height: 812 });
            await open(page, "browse", "memory-short", {
              page: "card",
              language,
              dark: String(dark),
              schedule: String(schedule),
            });
          });
          const memory = page.getByRole("region", {
            name: language === "en" ? "Memory state" : "記憶状態",
            exact: true,
          });
          await test.step("When: memory estimates and the chart are read", async () => {
            await memory.scrollIntoViewIfNeeded();
          });
          await test.step("Then: recall, reference time, saved review time and retention target are described separately", async () => {
            await expect(
              memory.getByText(language === "en" ? "Estimated recall: 100%" : "推定想起率: 100%", { exact: true })
            ).toBeVisible();
            await expect(memory.getByRole("img")).toHaveAccessibleName(/Forgetting curve|忘却曲線/);
            await expect(memory.getByRole("img")).toHaveAccessibleDescription(/FSRS/);
            expect(await page.locator("html").evaluate((element) => element.scrollWidth <= innerWidth)).toBe(true);
          });
          await test.step("When: the user selects long-term and short-term chart ranges", async () => {
            await memory
              .getByRole("combobox", { name: language === "en" ? "Chart range" : "グラフの期間", exact: true })
              .selectOption("long");
          });
          const longPath = await memory.locator("svg path").getAttribute("d");
          await test.step("Then: changing the visible period preserves the same current estimate", async () => {
            await memory.getByRole("combobox").selectOption("short");
            await expect(memory.locator("svg path")).not.toHaveAttribute("d", longPath!);
            await expect(memory.getByText(/100%/, { exact: false }).first()).toBeVisible();
          });
        });
      }

// @case PLAYWRIGHT-CARD-VIEW-06 card-view 6 render normal
test("PLAYWRIGHT-CARD-VIEW-06 an unrated card shows no invented numeric memory state", async ({ page }) => {
  await test.step("Given: an unrated anonymously owned card", async () => {
    await open(page, "browse", "list", { page: "card" });
  });
  await test.step("When: the memory section is read", async () => {
    await page.getByRole("region", { name: "Memory state", exact: true }).scrollIntoViewIfNeeded();
  });
  await test.step("Then: FSRS has not started and no curve or percentage is presented", async () => {
    const memory = page.getByRole("region", { name: "Memory state", exact: true });
    await expect(memory).toContainText("No FSRS memory state yet.");
    await expect(memory.getByRole("img")).toHaveCount(0);
    await expect(memory).not.toContainText("%");
  });
});

for (const operation of ["switch", "return", "day-change"]) {
  // @case PLAYWRIGHT-CARD-VIEW-07 card-view 7 interaction normal
  // @title Refresh memory estimates on card changes, reopening and each day counted from the last review
  test(`PLAYWRIGHT-CARD-VIEW-07 refreshes the reference time after ${operation}`, async ({ page }) => {
    await test.step("Given: a rated card displayed one second before another day is counted since its last review", async () => {
      await page.clock.install({ time: Date.UTC(2026, 6, 1, 23, 59, 59) });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 23, 59, 59));
      await open(page, "browse", "memory-short", { page: "card" });
      await expect(page.getByText("As of Jul 1, 2026, 11:59 PM", { exact: true })).toBeVisible();
    });
    await test.step("When: the reference time advances and the specified viewing event occurs", async () => {
      await page.clock.runFor(1000);
      if (operation === "switch") await callScenario(page, "browse", "navigate", "/card/browse-card-1");
      if (operation === "return") {
        await callScenario(page, "browse", "navigate", "/deck/browse-deck");
        await callScenario(page, "browse", "navigate", "/card/browse-card-0");
      }
    });
    await test.step("Then: the reference label and chart belong to the currently displayed card and the new reference time", async () => {
      await expect(page.getByText("As of Jul 2, 2026, 12:00 AM", { exact: true })).toBeVisible();
      await expect(page.getByRole("region", { name: "Memory state", exact: true }).getByRole("img")).toBeVisible();
      if (operation === "switch")
        await expect(page.getByRole("region", { name: "Card answer", exact: true })).toContainText("Second answer");
    });
  });
}

for (const count of [1, 2]) {
  // @case PLAYWRIGHT-CARD-VIEW-11 card-view 11 render error
  // @title Distinguish unreadable memory from an unrated card
  test(`PLAYWRIGHT-CARD-VIEW-11 unreadable memory is unavailable rather than unrated count=${count}`, async ({
    page,
  }) => {
    await test.step("Given: card data that could not be read is excluded by the persistence boundary", async () => {
      await open(page, "browse", "list", { page: "card" });
      await callScenario(page, "browse", "invalidCards", count);
    });
    await test.step("When: the unavailable card route renders", async () => {
      await expect(page.getByRole("heading", { name: "Card not found", exact: true })).toBeVisible();
    });
    await test.step("Then: the recovery warning identifies unreadable data without showing an unrated estimate", async () => {
      await expect(page.getByText(/saved cards could not be loaded/)).toContainText(`(${count})`);
      await expect(page.getByText(/No FSRS memory state yet/)).toHaveCount(0);
    });
  });
}

for (const variant of ["memory-short", "memory-long"]) {
  // @case PLAYWRIGHT-CARD-VIEW-08 card-view 8 interaction normal
  // @title Show rated memory at the current time and switch chart ranges
  test(`PLAYWRIGHT-CARD-VIEW-08 elapsed hours reduce recall without changing saved review metadata for ${variant}`, async ({
    page,
  }) => {
    await test.step("Given: a rated card with a fixed last review and next due time", async () => {
      await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
      await open(page, "browse", variant, { page: "card" });
    });
    const memory = page.getByRole("region", { name: "Memory state", exact: true });
    const before = await memory.getByText(/^Estimated recall:/).innerText();
    const lastReview = await memory.locator("dd").nth(0).innerText();
    const nextReview = await memory.locator("dd").nth(1).innerText();
    await test.step("When: two hours pass and the viewing page regains focus", async () => {
      await page.clock.runFor(7200000);
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    });
    await test.step("Then: current recall falls and the reference advances while saved review dates remain unchanged", async () => {
      await expect(memory.getByText(/^Estimated recall:/)).not.toHaveText(before);
      await expect(memory.getByText("As of Jul 1, 2026, 2:00 PM", { exact: true })).toBeVisible();
      await expect(memory.locator("dd").nth(0)).toHaveText(lastReview);
      await expect(memory.locator("dd").nth(1)).toContainText(nextReview);
    });
  });
}

test("PLAYWRIGHT-CARD-VIEW-08 expands the long-term curve for a mature 180-day review interval", async ({ page }) => {
  await test.step("Given: a mature rated Card whose next review is 180 days after the fixed current review time", async () => {
    await open(page, "browse", "memory-mature", { page: "card" });
  });
  const memory = page.getByRole("region", { name: "Memory state", exact: true });
  const chart = memory.getByRole("img");
  const markerDistance = async () => {
    await expect(chart.locator("path")).toBeVisible();
    await expect(chart.locator("circle")).toHaveCount(2);
    await expect(chart.locator("rect")).toHaveCount(1);
    await expect(chart.locator('line[stroke-dasharray="5 4"]')).toHaveCount(1);
    await expect(chart.getByText("Next review", { exact: true })).toBeVisible();
    const bounds = await chart.boundingBox();
    const last = await chart.locator("circle").first().boundingBox();
    const next = await chart.locator("rect").boundingBox();
    if (!bounds || !last || !next) throw new Error("Missing chart or review marker");
    expect(next.x).toBeGreaterThanOrEqual(bounds.x);
    expect(next.y).toBeGreaterThanOrEqual(bounds.y);
    expect(next.x + next.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    expect(next.y + next.height).toBeLessThanOrEqual(bounds.y + bounds.height);
    const distance = next.x + next.width / 2 - (last.x + last.width / 2);
    expect(distance).toBeGreaterThan(0);
    return distance;
  };
  const { reviewDates, shortPath } =
    await test.step("When: read the short-term chart and saved review dates", async () => {
      await memory.scrollIntoViewIfNeeded();
      return {
        reviewDates: await memory.locator("dd").allTextContents(),
        shortPath: (await chart.locator("path").getAttribute("d")) ?? "",
      };
    });
  const shortDistance =
    await test.step("Then: the short-term chart includes the last-review, current-time, next-review, and target markers", async () => {
      expect(shortPath).toBeTruthy();
      return markerDistance();
    });
  await test.step("When: select the long-term range for the same mature Card", async () => {
    await memory.getByRole("combobox", { name: "Chart range", exact: true }).selectOption("long");
  });
  await test.step("Then: the visible period at least doubles, the next-review marker stays inside the chart and saved values are unchanged", async () => {
    await expect(chart.locator("path")).not.toHaveAttribute("d", shortPath);
    // The same 180 days occupy at most half the distance, allowing for pixel rounding.
    expect(await markerDistance()).toBeLessThanOrEqual(shortDistance / 2 + 1);
    await expect(memory.locator("dd")).toHaveText(reviewDates);
    await expect(memory.getByText("Estimated recall: 100%", { exact: true })).toBeVisible();
  });
});
