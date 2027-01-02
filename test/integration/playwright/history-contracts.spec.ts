import type { Page } from "@playwright/test";
import { expect, test, open, callScenario } from "./fixtures";

test.use({ fixedTime: false });

const referenceTime = Date.UTC(2026, 6, 1, 12);
const total = (page: Page, metric: "Started" | "Completed") =>
  page
    .getByRole("term")
    .filter({ hasText: new RegExp(`^${metric}$`, "u") })
    .locator("..")
    .getByRole("definition");
const chart = (page: Page) => page.getByRole("radiogroup", { name: /Starts and completions in the selected period/ });
const recent = (page: Page) => page.getByRole("region", { name: "Recent sessions", exact: true });

async function start(page: Page, variant: string, parameters: Record<string, string> = {}, time = referenceTime) {
  await page.clock.setFixedTime(new Date(time));
  await open(page, "history-contracts", variant, parameters);
}

async function selectRange(page: Page, startDate: string, endDate: string) {
  const toggle = page.getByRole("button", { name: "Custom range", exact: true });
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  await page.getByLabel("Start date", { exact: true }).fill(startDate);
  await page.getByLabel("End date", { exact: true }).fill(endDate);
  await page.getByRole("button", { name: "Apply", exact: true }).click();
}

async function expectCounts(page: Page, started: number, completed: number) {
  await expect(total(page, "Started")).toHaveText(String(started));
  await expect(total(page, "Completed")).toHaveText(String(completed));
  await expect(chart(page)).toBeVisible();
  await expect
    .poll(async () => {
      const descriptions = await chart(page)
        .locator("[title]")
        .evaluateAll((buckets) => buckets.map((bucket) => bucket.getAttribute("title") ?? ""));
      return descriptions.reduce(
        (sum, text) => {
          const counts = /Started (?<started>\d+) \/ Completed (?<completed>\d+)/u.exec(text)?.groups;
          return {
            started: sum.started + Number(counts?.started ?? 0),
            completed: sum.completed + Number(counts?.completed ?? 0),
          };
        },
        { started: 0, completed: 0 }
      );
    })
    .toEqual({ started, completed });
}

for (const anonymous of [false, true]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-12 study-history 13 render normal
  // @title Distinguish cached results from complete history
  test(`PLAYWRIGHT-STUDY-HISTORY-12 cached history has the correct storage notice for anonymous=${String(anonymous)}`, async ({
    page,
  }) => {
    await test.step("Given: The history subscription has delivered a cached completion for the selected identity", () =>
      start(page, "cache", { anonymous: String(anonymous) }));
    await test.step("When: Display the available study history", async () => {
      await expect(total(page, "Completed")).toBeVisible();
    });
    await test.step("Then: Loaded counts remain visible and the notice describes their actual storage scope", async () => {
      await expectCounts(page, 1, 1);
      await expect(recent(page).getByRole("listitem")).toHaveCount(1);
      if (anonymous) {
        await expect(
          page.getByText(/^Saved only in this browser\. Clearing browser data can erase it\./u)
        ).toBeVisible();
        await expect(page.getByText(/Cloud history may be incomplete/)).toHaveCount(0);
      } else {
        await expect(
          page.getByText(/Showing records available on this device\. Cloud history may be incomplete while offline\./u)
        ).toBeVisible();
        await expect(page.getByText(/^Saved only in this browser\. Clearing browser data can erase it\./u)).toHaveCount(
          0
        );
      }
    });
  });
}

// @case PLAYWRIGHT-STUDY-HISTORY-13 study-history 16 interaction normal
// @title Include both calendar dates and the selected deck
test("PLAYWRIGHT-STUDY-HISTORY-13 includes both local calendar dates across day, month, and year boundaries", async ({
  page,
}) => {
  await test.step("Given: Both Decks have starts and completions inside and outside each chosen range", () =>
    start(page, "boundary"));
  for (const range of [
    { start: "2026-07-01", end: "2026-07-01", label: "Jul 1, 2026", days: 1, dayCount: "1 day" },
    { start: "2026-06-30", end: "2026-07-01", label: "Jun 30, 2026", days: 2, dayCount: "2 days" },
    { start: "2025-12-31", end: "2026-01-01", label: "Dec 31, 2025", days: 2, dayCount: "2 days" },
  ]) {
    await test.step(`When: Apply ${range.start} through ${range.end}`, async () => {
      await callScenario(page, "history-contracts", "seedBoundary", range);
      await selectRange(page, range.start, range.end);
    });
    await test.step("Then: Totals, chart, recent sessions, and daily counts include only the requested dates", async () => {
      await expectCounts(page, 3, 4);
      await expect(page).toHaveURL(new RegExp(`start=${range.start}.*end=${range.end}`, "u"));
      await page.getByText(`Show daily counts · ${range.dayCount}`, { exact: true }).click();
      await expect(page.getByRole("table", { name: "Daily counts", exact: true }).getByRole("row")).toHaveCount(
        range.days + 1
      );
      await expect(page.getByRole("rowheader", { name: range.label, exact: true })).toBeVisible();
      await expect(recent(page).getByRole("button", { name: "Show all 4 sessions", exact: true })).toBeVisible();
      await page.getByText(`Show daily counts · ${range.dayCount}`, { exact: true }).click();
    });
    await test.step("When: Select one Deck without changing the range", async () => {
      await page.getByRole("combobox", { name: "Deck", exact: true }).selectOption("contract-deck");
    });
    await test.step("Then: A completion whose start precedes the range still contributes to that Deck", async () => {
      await expectCounts(page, 2, 3);
      await expect(page.getByLabel("Start date", { exact: true })).toHaveValue(range.start);
      await expect(page.getByLabel("End date", { exact: true })).toHaveValue(range.end);
      await expect(recent(page).getByRole("listitem")).toHaveCount(3);
    });
    await test.step("When: Restore the previous filter and move forward again through browser history", async () => {
      await page.goBack();
      await expectCounts(page, 3, 4);
      await page.goForward();
    });
    await test.step("Then: The selected Deck and the explicit date range are restored together", async () => {
      await expectCounts(page, 2, 3);
      await expect(page.getByRole("combobox", { name: "Deck", exact: true })).toHaveValue("contract-deck");
      await expect(page.getByLabel("Start date", { exact: true })).toHaveValue(range.start);
      await expect(page.getByLabel("End date", { exact: true })).toHaveValue(range.end);
      await page.getByRole("combobox", { name: "Deck", exact: true }).selectOption("");
    });
  }
});

test.describe("Santiago daylight-saving calendar dates", () => {
  test.use({ timezoneId: "America/Santiago" });
  test("PLAYWRIGHT-STUDY-HISTORY-13 preserves local dates when September 6 has no midnight", async ({ page }) => {
    await test.step("Given: September 6 has no records and September 7 noon has one start and completion", () =>
      start(page, "santiago", {}, Date.UTC(2026, 8, 8, 12)));
    await test.step("When: Apply September 6 through September 7", () => selectRange(page, "2026-09-06", "2026-09-07"));
    await test.step("Then: Both dates appear and the September 7 record is included", async () => {
      await expectCounts(page, 1, 1);
      await page.getByText("Show daily counts · 2 days", { exact: true }).click();
      await expect(page.getByRole("row", { name: "Sep 7, 2026 1 1", exact: true })).toBeVisible();
      await expect(page.getByRole("row", { name: "Sep 6, 2026 0 0", exact: true })).toBeVisible();
    });
    await test.step("When: Apply September 5 through September 6", () => selectRange(page, "2026-09-05", "2026-09-06"));
    await test.step("Then: The range stops before September 7 and retains exactly two local dates", async () => {
      await expectCounts(page, 0, 0);
      await page.getByText("Show daily counts · 2 days", { exact: true }).click();
      await expect(page.getByRole("row", { name: "Sep 5, 2026 0 0", exact: true })).toBeVisible();
      await expect(page.getByRole("row", { name: "Sep 6, 2026 0 0", exact: true })).toBeVisible();
      await expect(page.getByRole("rowheader", { name: "Sep 7, 2026", exact: true })).toHaveCount(0);
      await expect(recent(page).getByRole("listitem")).toHaveCount(0);
    });
  });
});

for (const condition of ["Deck", "account", "period"] as const) {
  // @case PLAYWRIGHT-STUDY-HISTORY-14 study-history 17 interaction normal
  // @title Discard late history results after a filter change
  test(`PLAYWRIGHT-STUDY-HISTORY-14 ignores results from the previous ${condition} after a filter change`, async ({
    page,
  }) => {
    await test.step("Given: The previous history reads are still pending", () => start(page, "delayed"));
    await test.step(`When: Change the ${condition} before the previous response arrives`, async () => {
      if (condition === "Deck")
        await page.getByRole("combobox", { name: "Deck", exact: true }).selectOption("second-history-deck");
      else if (condition === "account") await callScenario(page, "history-contracts", "changeOwner");
      else await page.getByRole("button", { name: "7 days", exact: true }).click();
    });
    await test.step("Then: Pending history does not display the previous summary or chart", async () => {
      await expect(total(page, "Started")).toHaveCount(0);
      await expect(chart(page)).toHaveCount(0);
      await expect(recent(page)).toHaveCount(0);
    });
    await test.step("When: Deliver the current result, followed by the previous result", async () => {
      await callScenario(page, "history-contracts", "latestResults");
      await expectCounts(page, 2, 2);
      await callScenario(page, "history-contracts", "staleResults");
    });
    await test.step("Then: Only the current result remains in every history display", async () => {
      await expectCounts(page, 2, 2);
      await expect(recent(page).getByRole("listitem")).toHaveCount(2);
      await page.getByText(/Show daily counts · /).click();
      await expect(
        page.getByRole("table", { name: "Daily counts", exact: true }).getByRole("row").nth(1).getByRole("cell")
      ).toHaveText(["2", "2"]);
    });
  });
}

for (const custom of [false, true]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-15 study-history 18 interaction normal
  // @title Refresh relative periods at midnight
  test(`PLAYWRIGHT-STUDY-HISTORY-15 midnight updates relative periods while preserving explicit dates custom=${String(custom)}`, async ({
    page,
  }) => {
    await test.step("Given: The history range is displayed immediately before local midnight", async () => {
      await page.clock.install({ time: referenceTime });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 23, 59, 59));
      await open(page, "history-contracts", "rollover", {
        query: custom ? "start=2026-06-25&end=2026-07-01" : "days=7",
      });
      await expectCounts(page, 2, 2);
      if (!custom) await page.getByRole("button", { name: "Custom range", exact: true }).click();
      await expect(page.getByLabel("End date", { exact: true })).toHaveAttribute("max", "2026-07-01");
    });
    await test.step("When: The browser clock crosses local midnight", () => page.clock.runFor(2000));
    await test.step("Then: The latest allowed date advances and only a relative range changes its results", async () => {
      await expect(page.getByLabel("End date", { exact: true })).toHaveAttribute("max", "2026-07-02");
      await expect(page.getByLabel("Start date", { exact: true })).toHaveValue(custom ? "2026-06-25" : "2026-06-26");
      await expect(page.getByLabel("End date", { exact: true })).toHaveValue(custom ? "2026-07-01" : "2026-07-02");
      await expectCounts(page, custom ? 2 : 1, custom ? 2 : 1);
      await expect(recent(page).getByRole("listitem")).toHaveCount(custom ? 2 : 1);
    });
  });
}

for (const custom of [false, true]) {
  test(`PLAYWRIGHT-STUDY-HISTORY-15 a device woken on a later day updates relative periods while preserving explicit dates custom=${String(custom)}`, async ({
    page,
  }) => {
    await test.step("Given: The history range is displayed at 22:00 and the device sleeps past midnight", async () => {
      await page.clock.install({ time: referenceTime });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 22));
      await open(page, "history-contracts", "rollover", {
        query: custom ? "start=2026-06-25&end=2026-07-01" : "days=7",
      });
      await expectCounts(page, 2, 2);
      // Move the wall clock without running timers, as when a sleeping device pauses them.
      await page.clock.setSystemTime(Date.UTC(2026, 6, 2, 8));
      await expect(page.getByText("Jun 25, 2026 – Jul 1, 2026", { exact: true })).toBeVisible();
    });
    await test.step("When: The user returns to the page at 8:00 on the next day", () =>
      page.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event("focus"));
      }));
    await test.step("Then: Only a relative range moves to the current date and changes its results", async () => {
      await expect(
        page.getByText(custom ? "Jun 25, 2026 – Jul 1, 2026" : "Jun 26, 2026 – Jul 2, 2026", { exact: true })
      ).toBeVisible();
      await expectCounts(page, custom ? 2 : 1, custom ? 2 : 1);
      if (!custom) await page.getByRole("button", { name: "Custom range", exact: true }).click();
      await expect(page.getByLabel("End date", { exact: true })).toHaveAttribute("max", "2026-07-02");
    });
  });
}

for (const custom of [false, true]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-30 study-history 30 interaction normal
  // @title Keep the reading position in the daily table at midnight
  test(`PLAYWRIGHT-STUDY-HISTORY-30 midnight keeps the open daily table, its page and focus custom=${String(custom)}`, async ({
    page,
  }) => {
    const older = page.getByRole("button", { name: "Older dates", exact: true });
    const table = page.getByRole("table", { name: "Daily counts" });
    await test.step("Given: Days 31 to 60 of 90 are open with focus on Older dates immediately before local midnight", async () => {
      await page.clock.install({ time: referenceTime });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 23, 59, 59));
      await open(page, "history-contracts", "rollover", {
        query: custom ? "start=2026-04-03&end=2026-07-01" : "days=90",
      });
      await page.getByText("Show daily counts · 90 days", { exact: true }).click();
      await older.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByText("31–60 of 90 days", { exact: true })).toBeVisible();
      await expect(table.getByRole("row", { name: "Jun 1, 2026 0 0", exact: true })).toBeVisible();
      await expect(older).toBeFocused();
    });
    await test.step("When: The browser clock crosses local midnight", () => page.clock.runFor(2000));
    await test.step("Then: Only a relative range moves by one day, and the same page stays open with the focus", async () => {
      await expect(
        page.getByText(custom ? "Apr 3, 2026 – Jul 1, 2026" : "Apr 4, 2026 – Jul 2, 2026", { exact: true })
      ).toBeVisible();
      await expect(page.getByText("31–60 of 90 days", { exact: true })).toBeVisible();
      await expect(
        table.getByRole("row", { name: custom ? "Jun 1, 2026 0 0" : "Jun 2, 2026 0 0", exact: true })
      ).toBeVisible();
      await expect(older).toBeFocused();
    });
    await test.step("When: Another range is selected", () =>
      page.getByRole("button", { name: "30 days", exact: true }).click());
    await test.step("Then: Its daily table starts closed", async () => {
      await expect(page.getByText("Show daily counts · 30 days", { exact: true })).toBeVisible();
      await expect(table).toHaveCount(0);
    });
  });
}

// @case PLAYWRIGHT-STUDY-HISTORY-16 study-history 19 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-16 shows one completed run consistently across thirty daily counts", async ({
  page,
}) => {
  await test.step("Given: Today's completed study is the only record in a thirty-day period", () =>
    start(page, "completed"));
  await test.step("When: Display study history with the daily table closed", async () => {
    await expect(page.getByRole("heading", { name: "Study history", exact: true })).toBeVisible();
  });
  await test.step("Then: Totals, chart, and the recent completed run agree", async () => {
    await expectCounts(page, 1, 1);
    await expect(recent(page).getByRole("listitem")).toHaveCount(1);
    await expect(recent(page).getByText("Completed", { exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Daily counts", exact: true })).not.toBeVisible();
    await expect(page.getByText(/Counts are cumulative: each new study session counts once/)).toBeVisible();
  });
  await test.step("When: Expand the daily counts", () =>
    page.getByText("Show daily counts · 30 days", { exact: true }).click());
  await test.step("Then: Today contains one start and completion and each other date has zero", async () => {
    const rows = page.getByRole("table", { name: "Daily counts", exact: true }).getByRole("row");
    await expect(rows).toHaveCount(31);
    await expect(rows.nth(1).getByRole("cell")).toHaveText(["1", "1"]);
    await expect(rows.nth(1).getByRole("rowheader")).toHaveText("Jul 1, 2026");
    await expect(page.getByRole("table", { name: "Daily counts", exact: true }).getByRole("cell")).toHaveText([
      "1",
      "1",
      ...Array<string>(58).fill("0"),
    ]);
  });
});

// @case PLAYWRIGHT-STUDY-HISTORY-17 study-history 20 render normal
test("PLAYWRIGHT-STUDY-HISTORY-17 excludes abandoned study and deleted Decks from completion counts", async ({
  page,
}) => {
  await test.step("Given: An unfinished study was abandoned and a deleted Deck has a completed study record", () =>
    start(page, "abandoned"));
  await test.step("When: Display the current period", async () => {
    await expect(page.getByRole("heading", { name: "Study history", exact: true })).toBeVisible();
  });
  await test.step("Then: Only the visible Deck's start is counted and its recent run is abandoned", async () => {
    await expectCounts(page, 1, 0);
    await expect(recent(page).getByRole("listitem")).toHaveCount(1);
    await expect(recent(page).getByText("Abandoned", { exact: true })).toBeVisible();
    await expect(recent(page).getByText("Deleted history deck", { exact: true })).toHaveCount(0);
    await expect(
      page
        .getByRole("combobox", { name: "Deck", exact: true })
        .getByRole("option", { name: "Deleted history deck", exact: true })
    ).toHaveCount(0);
  });
});

for (const example of [
  {
    locale: "en",
    ticks: ["Jul 1 2024", "Mar 1 2025", "Oct 31 2025", "Jul 1 2026"],
    bars: [
      "Dec 3, 2024 – Jan 2, 2025: Started 0 / Completed 0",
      "Dec 10, 2025 – Jan 9, 2026: Started 0 / Completed 0",
      "Jun 14, 2026 – Jul 1, 2026: Started 1 / Completed 1",
    ],
  },
  {
    locale: "ja",
    ticks: ["7月1日 2024年", "3月1日 2025年", "10月31日 2025年", "7月1日 2026年"],
    bars: [
      "2024年12月3日 – 2025年1月2日: 開始 0 / 完了 0",
      "2025年12月10日 – 2026年1月9日: 開始 0 / 完了 0",
      "2026年6月14日 – 2026年7月1日: 開始 1 / 完了 1",
    ],
  },
]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-28 study-history 28 render normal
  // @title Tell the years apart on a chart that spans several years
  test(`PLAYWRIGHT-STUDY-HISTORY-28 names the years of a two-year chart on a narrow screen locale=${example.locale}`, async ({
    page,
  }) => {
    const graph = page.getByRole("figure").getByRole("radiogroup");
    await test.step("Given: A 320x568 screen and a period of exactly two years that ends today", async () => {
      await page.setViewportSize({ width: 320, height: 568 });
      await start(page, "completed", { locale: example.locale, query: "start=2024-07-01&end=2026-07-01" });
    });
    await test.step("When: Display the chart", async () => {
      await expect(graph).toBeVisible();
    });
    const dates = graph.locator(":scope > div").last();
    await test.step("Then: Every date on the axis has its year and the dates fit in the chart", async () => {
      await expect(dates.locator(":scope > span")).toHaveText(example.ticks, { useInnerText: true });
      expect(await dates.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    });
    await test.step("Then: Bars that cross New Year name both years and today's study stays in the last bar", async () => {
      for (const bar of example.bars) await expect(graph.getByTitle(bar, { exact: true })).toHaveCount(1);
      await expect(graph.locator("[title]").last()).toHaveAttribute("title", example.bars[2] ?? "");
    });
  });
}

// @case PLAYWRIGHT-STUDY-HISTORY-25 study-history 25 render normal
test("PLAYWRIGHT-STUDY-HISTORY-25 lists Decks by name after All decks", async ({ page }) => {
  await test.step("Given: Three Decks whose saved order differs from their names, one of them selected for seven days", () =>
    start(page, "deck-order", { query: "deckId=order-c&days=7" }));
  const select = page.getByRole("combobox", { name: "Deck", exact: true });
  await test.step("When: Display the Deck choices", async () => {
    await expect(select).toBeVisible();
  });
  await test.step("Then: All decks comes first and the Decks follow by name", async () => {
    await expect(select.getByRole("option")).toHaveText(["All decks", "Adjectives", "Nouns", "Verbs"]);
  });
  await test.step("Then: The selected Deck and period stay selected", async () => {
    await expect(select).toHaveValue("order-c");
    await expect(page.getByRole("button", { name: "7 days", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

// @case PLAYWRIGHT-STUDY-HISTORY-27 study-history 27 interaction normal
test("PLAYWRIGHT-STUDY-HISTORY-27 opens the Deck of a recent session and returns to the same history", async ({
  page,
}) => {
  const link = recent(page).getByRole("link", { name: "Japanese verbs", exact: true });
  await test.step("Given: One Deck's history for seven days lists a completed session", async () => {
    await start(page, "completed", { query: "deckId=contract-deck&days=7" });
    await expect(link).toBeVisible();
  });
  await test.step("When: The Deck name is activated with the keyboard", async () => {
    await link.focus();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: The Card list of that Deck opens", async () => {
    await expect(page).toHaveURL(/\/deck\/contract-deck$/u);
    await expect(page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true })).toBeVisible();
  });
  await test.step("When: The browser goes back", () => page.goBack());
  await test.step("Then: The same Deck and period are still selected", async () => {
    await expect(page).toHaveURL(/\/study-history\?deckId=contract-deck&days=7$/u);
    await expect(page.getByRole("combobox", { name: "Deck", exact: true })).toHaveValue("contract-deck");
    await expect(page.getByRole("button", { name: "7 days", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

for (const custom of [false, true]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-26 study-history 26 interaction normal
  // @title Close and reopen the custom dates without changing the period
  test(`PLAYWRIGHT-STUDY-HISTORY-26 Custom range closes its dates and keeps the period custom=${String(custom)}`, async ({
    page,
  }) => {
    const query = custom ? "start=2026-06-25&end=2026-07-01" : "days=7";
    const toggle = page.getByRole("button", { name: "Custom range", exact: true });
    const startDate = page.getByLabel("Start date", { exact: true });
    await test.step("Given: The custom dates are open for the applied period", async () => {
      await start(page, "completed", { query });
      if (!custom) await toggle.click();
      await expect(startDate).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
    });
    await test.step("When: Custom range is pressed", () => toggle.click());
    await test.step("Then: The dates close and the applied period and its counts stay", async () => {
      await expect(startDate).toHaveCount(0);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(page).toHaveURL(new RegExp(`/study-history\\?${query}$`, "u"));
      await expect(page.getByText("Jun 25, 2026 – Jul 1, 2026", { exact: true })).toBeVisible();
      await expectCounts(page, 1, 1);
    });
    await test.step("When: Custom range is pressed again", () => toggle.click());
    await test.step("Then: The dates of the applied period are shown again", async () => {
      await expect(startDate).toHaveValue("2026-06-25");
      await expect(page.getByLabel("End date", { exact: true })).toHaveValue("2026-07-01");
    });
  });
}

for (const custom of [false, true]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-18 study-history 21 interaction error
  // @title Retry failures without partial totals
  test(`PLAYWRIGHT-STUDY-HISTORY-18 retries a partial failure without displaying a partial aggregate custom=${String(custom)}`, async ({
    page,
  }) => {
    const query = custom ? "start=2026-06-30&end=2026-07-01" : "days=7";
    await test.step("Given: One history read succeeds and the other fails for the selected range", () =>
      start(page, "partial-failure", { query }));
    await test.step("When: Observe the failed history read", async () => {
      await expect(page.getByRole("alert").filter({ hasText: "Unable to load study history." })).toBeVisible();
    });
    await test.step("Then: The partial success does not become a summary, chart, or recent-session list", async () => {
      await expect(total(page, "Started")).toHaveCount(0);
      await expect(chart(page)).toHaveCount(0);
      await expect(recent(page)).toHaveCount(0);
    });
    await test.step("When: Retry after the external read can return the complete result", async () => {
      await callScenario(page, "history-contracts", "allowRetry");
      await page.getByRole("button", { name: "Retry", exact: true }).click();
    });
    await test.step("Then: The selected period is retained and every display uses the complete latest result", async () => {
      await expect(page).toHaveURL(new RegExp(`/study-history\\?${query.replaceAll("&", ".*")}$`, "u"));
      await expectCounts(page, 2, 2);
      await expect(recent(page).getByRole("listitem")).toHaveCount(2);
      await expect(page.getByRole("alert").filter({ hasText: "Unable to load study history." })).toHaveCount(0);
    });
  });
}

for (const invalid of [
  { name: "missing start", start: "", end: "2026-07-01", message: "Enter a valid date." },
  { name: "nonexistent date", start: "2026-02-30", end: "2026-07-01", message: "Enter a valid date." },
  {
    name: "reversed dates",
    start: "2026-07-01",
    end: "2026-06-30",
    message: "End date must be on or after start date.",
  },
  { name: "future end", start: "2026-07-01", end: "2026-07-02", message: "End date must be today or earlier." },
]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-19 study-history 22 interaction error
  // @title Keep the current period after an invalid date
  test(`PLAYWRIGHT-STUDY-HISTORY-19 retains the active range after ${invalid.name} is submitted`, async ({ page }) => {
    await test.step("Given: A valid period and its completed history are displayed", async () => {
      await start(page, "completed", { query: "days=7" });
      await expectCounts(page, 1, 1);
    });
    await test.step(`When: Submit ${invalid.name} as a custom range`, async () => {
      await page.getByRole("button", { name: "Custom range", exact: true }).click();
      if (invalid.name === "nonexistent date") {
        await page.getByLabel("Start date", { exact: true }).evaluate((element, value) => {
          if (!(element instanceof HTMLInputElement)) throw new Error("Start date must be a native date input");
          // Native date inputs reject this calendar date before the application receives the empty value.
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
          setter?.call(element, value);
          element.dispatchEvent(new Event("input", { bubbles: true }));
          element.dispatchEvent(new Event("change", { bubbles: true }));
        }, invalid.start);
      } else await page.getByLabel("Start date", { exact: true }).fill(invalid.start);
      await page.getByLabel("End date", { exact: true }).fill(invalid.end);
      await page.getByRole("button", { name: "Apply", exact: true }).click();
    });
    await test.step("Then: The validation error leaves the active URL and displayed results intact", async () => {
      await expect(page.getByRole("alert").filter({ hasText: invalid.message })).toBeVisible();
      await expect(page).toHaveURL(/\/study-history\?days=7$/u);
      await expectCounts(page, 1, 1);
      await expect(page.getByText("Jun 25, 2026 – Jul 1, 2026", { exact: true })).toBeVisible();
    });
  });
}

for (const query of [
  "days=0",
  "days=unknown",
  "start=2026-07-01",
  "start=2026-02-30&end=2026-03-01",
  "start=2026-07-01&end=2026-06-30",
  "start=2026-07-01&end=2026-07-02",
]) {
  // @case PLAYWRIGHT-STUDY-HISTORY-20 study-history 23 interaction error
  // @title Recover from an invalid URL period
  test(`PLAYWRIGHT-STUDY-HISTORY-20 recovers from invalid URL range ${query}`, async ({ page }) => {
    await test.step("Given: The history URL specifies an invalid date range", () =>
      start(page, "completed", { query }));
    await test.step("When: Display the invalid requested period", async () => {
      await expect(page.getByRole("alert").filter({ hasText: "This date range is invalid." })).toBeVisible();
    });
    await test.step("Then: No replacement period is silently shown", async () => {
      await expect(total(page, "Started")).toHaveCount(0);
      await expect(chart(page)).toHaveCount(0);
    });
    await test.step("When: Select a valid seven-day period", () =>
      page.getByRole("button", { name: "7 days", exact: true }).click());
    await test.step("Then: The new URL, complete counts, and chart use the valid period", async () => {
      await expect(page).toHaveURL(/\/study-history\?days=7$/u);
      await expectCounts(page, 1, 1);
      await expect(page.getByRole("alert").filter({ hasText: "This date range is invalid." })).toHaveCount(0);
    });
  });
}
