import type { Locator, Page } from "@playwright/test";
import { controlContrast } from "./contrast";
import { test, expect, open, readEvents, callScenario } from "./fixtures";

const domain = "study-contracts";
const now = Date.UTC(2026, 6, 1, 12);
const deckId = "contract-deck";
const startPath = `/deck/${deckId}/start`;
const studyPath = `/deck/${deckId}/study`;
const cardIds = Array.from({ length: 5 }, (_, index) => `contract-card-${index}`);
type Snapshot = {
  cards: {
    id: string;
    fsrs: unknown;
    frontText: string;
    backText: string;
    tags: string[];
    uid: string;
    deckId: string;
    createdAt: number;
  }[];
  session?: { sessionId: string; currentIndex: number; cardOrderIds: string[] };
  preferences: { controls: Record<string, unknown>; study: Record<string, unknown> };
  decks: { studyFilter?: unknown; cardFilter?: unknown }[];
};
const inspect = (page: Page) => callScenario<Snapshot>(page, domain, "snapshot");
const events = async (page: Page, name: string) => (await readEvents(page)).filter((event) => event.name === name);
const direction = (page: Page, name = "right") => page.getByRole("button", { name: new RegExp(`^Swipe ${name}:`) });
const nextCard = (page: Page, name = "Second") => expect(page.getByRole("button", { name, exact: true })).toBeVisible();
async function start(page: Page) {
  await page.getByRole("button", { name: /^Start [\d,]+ cards?$/, exact: true }).click();
}
async function navigate(page: Page, path: string) {
  await callScenario(page, domain, "navigate", path);
}

for (const changed of ["cards", "preferences", "time"] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-START-05 study-session-start 5 interaction normal
  // @title Reevaluate cards, preferences and time at Start
  test(`PLAYWRIGHT-STUDY-SESSION-START-05 selects current ${changed} when Start is activated`, async ({ page }) => {
    await test.step("Given: an open start screen whose candidates change before activation", async () => {
      await open(page, domain, changed === "time" ? "start-expired" : "start");
      if (changed === "cards") await callScenario(page, domain, "updateCards", "new");
      if (changed === "preferences")
        await callScenario(page, domain, "setOptions", { study: { maxNumberOfCardsToLearn: 1 } });
      if (changed === "time") await page.clock.setFixedTime(now + 60_000);
    });
    await test.step("When: activate Start with the currently selected filter", async () => {
      await start(page);
    });
    await test.step("Then: the saved order and first visible prompt use current inputs", async () => {
      const expected =
        changed === "cards" ? [cardIds[1]] : changed === "preferences" ? [cardIds[0]] : [cardIds[0], cardIds[1]];
      expect((await events(page, "startStudy"))[0]?.args[0]).toMatchObject({ cardOrderIds: expected });
      await nextCard(page, changed === "cards" ? "New candidate" : "Hello");
      expect((await inspect(page)).session?.cardOrderIds).toEqual(expected);
    });
  });
}

for (const account of ["anonymous", "regular"] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-START-07 study-session-start 7 interaction normal
  // @title Refresh the count at deadlines and when the page or data changes
  test(`PLAYWRIGHT-STUDY-SESSION-START-07 refreshes deadlines and changed inputs for ${account}`, async ({ page }) => {
    await test.step("Given: a fixed clock and a future review alongside one new Card", async () => {
      await page.clock.install({ time: now });
      await page.clock.pauseAt(now);
      await open(page, domain, "start-clock", { account });
      await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeVisible();
    });
    await test.step("When: the review deadline arrives without leaving the screen", async () => {
      await page.clock.runFor(60_001);
    });
    await test.step("Then: the due Card returns to the candidate count", async () => {
      await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeVisible();
    });
    await test.step("When: the wall clock moves backwards and the page regains focus", async () => {
      await page.clock.setSystemTime(now);
      await callScenario(page, domain, "focusWindow");
    });
    await test.step("Then: eligibility is recalculated at the earlier current time", async () => {
      await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeVisible();
    });
    await test.step("When: the clock moves forwards and the page becomes visible again", async () => {
      await page.clock.setSystemTime(now + 120_000);
      await callScenario(page, domain, "visibleDocument");
    });
    await test.step("Then: current-time eligibility is restored", async () => {
      await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeVisible();
    });
    await test.step("When: Cards and the review-schedule setting change", async () => {
      await callScenario(page, domain, "updateCards", "future");
    });
    await test.step("Then: the new future-only result is disabled", async () => {
      await expect(page.getByRole("button", { name: "Start 0 cards", exact: true })).toBeDisabled();
    });
    await test.step("When: turn off respect for review dates", async () => {
      await page.getByText("Respect review schedule", { exact: true }).click();
    });
    await test.step("Then: the future Card is included immediately", async () => {
      await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeEnabled();
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-START-08 study-session-start 8 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-08 keeps study and browsing tag filters independent", async ({ page }) => {
  await test.step("Given: study selects A while browsing selects B", async () => {
    await open(page, domain, "start-independent");
  });
  await test.step("When: inspect the study candidates and navigate to the Card list", async () => {
    await expect(page.getByRole("button", { name: "Start 4 cards", exact: true })).toBeEnabled();
    await navigate(page, `/deck/${deckId}`);
  });
  await test.step("Then: the list uses B and both saved filters remain independent", async () => {
    await expect(page.getByRole("heading", { name: "Japanese verbs", exact: true })).toBeVisible();
    await expect(page.getByText("Second", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Hello", { exact: true })).toHaveCount(0);
    expect((await inspect(page)).decks[0]).toMatchObject({
      studyFilter: { selectedTags: ["A"] },
      cardFilter: { selectedTags: ["B"] },
    });
  });
  await test.step("When: open Deck browsing", async () => {
    await navigate(page, `/deck/${deckId}/view`);
  });
  await test.step("Then: browsing begins with the B-filtered Card without overwriting study tags", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toHaveText("Second");
    expect((await inspect(page)).decks[0]).toMatchObject({
      studyFilter: { selectedTags: ["A"] },
      cardFilter: { selectedTags: ["B"] },
    });
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-09 study-session-start 9 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-09 refuses to start the previous account's Deck", async ({ page }) => {
  await test.step("Given: a start screen followed by an account change", async () => {
    await open(page, domain, "start");
    await callScenario(page, domain, "changeAccount");
  });
  await test.step("When: attempt Start after the identity changes", async () => {
    const button = page.getByRole("button", { name: /^Start \d+ cards?$/, exact: true });
    if (await button.count()) await button.click();
  });
  await test.step("Then: no session for the previous owner is saved or entered", async () => {
    expect(await events(page, "startStudy")).toHaveLength(0);
    await expect(page).not.toHaveURL(new RegExp(`${studyPath}$`));
  });
});

for (const variant of ["start-pending", "start-restart-pending"] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-START-10 study-session-start 10 interaction normal
  // @title Prevent duplicate starts and restarts during a save
  test(`PLAYWRIGHT-STUDY-SESSION-START-10 locks selection and repeated ${variant}`, async ({ page }) => {
    await test.step("Given: starting saves are held pending", async () => {
      await open(page, domain, variant);
      await page.locator("summary").click();
    });
    await test.step("When: activate Start and repeat its keyboard shortcut while waiting", async () => {
      await start(page);
      await page.keyboard.press("Enter");
    });
    await test.step("Then: selection and options are disabled and a second session is not created", async () => {
      await expect(page).toHaveURL(new RegExp(`${startPath}$`));
      expect(await events(page, "startStudy")).toHaveLength(1);
      await expect(page.getByRole("button", { name: "Start 5 cards", exact: true })).toBeDisabled();
      for (const input of await page.locator("input").all()) await expect(input).toBeDisabled();
    });
    await test.step("When: the pending save succeeds", async () => {
      await callScenario(page, domain, "resolvePending");
    });
    await test.step("Then: navigation starts from the new session's first front", async () => {
      await nextCard(page, "Hello");
      await expect(page).toHaveURL(new RegExp(`${studyPath}$`));
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-START-49 study-session-start 27 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-49 explains that another deck's start is still being saved", async ({ page }) => {
  const startButton = page.getByRole("button", { name: "Start 1 card", exact: true });
  const reason = page.getByText("Saving the study session you started…", { exact: true });
  await test.step("Given: the save of a started session is held and its page is left", async () => {
    await open(page, domain, "start-pending-other-deck");
    await start(page);
    await expect(page.getByRole("button", { name: "Start 5 cards", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "tango", exact: true }).click();
  });
  await test.step("When: another deck's start screen opens and Enter is pressed", async () => {
    await page.getByRole("button", { name: "Study Other deck", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Other deck", exact: true })).toBeVisible();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: Start is disabled with the reason and no other session is created", async () => {
    await expect(startButton).toBeDisabled();
    await expect(reason).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Shuffle cards" })).toBeEnabled();
    expect(await events(page, "startStudy")).toHaveLength(1);
  });
  await test.step("When: the held save succeeds", async () => {
    await callScenario(page, domain, "resolvePending");
  });
  await test.step("Then: the same page offers Start again without the reason", async () => {
    await expect(startButton).toBeEnabled();
    await expect(reason).toHaveCount(0);
    await expect(page).toHaveURL(/\/deck\/other-deck\/start$/);
  });
  await test.step("When: Start is pressed and its save succeeds", async () => {
    await start(page);
    await expect(startButton).toBeDisabled();
    await callScenario(page, domain, "resolvePending");
  });
  await test.step("Then: the other deck's session opens", async () => {
    await nextCard(page, "Other question");
    await expect(page).toHaveURL(/\/deck\/other-deck\/study$/);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-11 study-session-start 11 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-11 starts a new first Card after Restart", async ({ page }) => {
  await test.step("Given: Restart opens Start for a Deck previously at its third Card", async () => {
    await open(page, domain, "session", { index: "2" });
    await navigate(page, "/");
    await page.getByRole("button", { name: "Open actions for Japanese verbs", exact: true }).click();
    await page.getByRole("menuitem", { name: "Restart", exact: true }).click();
  });
  await test.step("When: begin a new session", async () => {
    await start(page);
  });
  await test.step("Then: its first front replaces the previous continuation position", async () => {
    await nextCard(page, "Hello");
    expect((await inspect(page)).session?.currentIndex).toBe(0);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-12 study-session-start 12 interaction error
test("PLAYWRIGHT-STUDY-SESSION-START-12 retains previous progress after a failed Restart and permits retry", async ({
  page,
}) => {
  let previous: Snapshot["session"];
  await test.step("Given: an existing third-Card session whose first restart save fails", async () => {
    await open(page, domain, "start-restart-retry");
    previous = (await inspect(page)).session;
  });
  await test.step("When: attempt the new session", async () => {
    await start(page);
  });
  await test.step("Then: failure is announced and the complete prior order and position remain", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to save");
    expect((await inspect(page)).session).toEqual(previous);
    await expect(page).toHaveURL(new RegExp(`${startPath}$`));
  });
  await test.step("When: retry Start", async () => {
    await start(page);
  });
  await test.step("Then: the successful new session begins from its first front", async () => {
    await nextCard(page, "Hello");
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-50 study-session-start 62 interaction error
// @title Explain a selection that is too large for one session and let the user lower it
test("PLAYWRIGHT-STUDY-SESSION-START-50 refuses a selection too large for one session and starts a lower one", async ({
  page,
}) => {
  await test.step("Given: 25,001 matching cards with no maximum", async () => {
    await open(page, domain, "start-many-cards");
    await expect(page.getByRole("button", { name: "Start 25,001 cards", exact: true })).toBeEnabled();
  });
  await test.step("When: attempt Start", async () => {
    await start(page);
  });
  await test.step("Then: the limit and both ways to meet it are explained, and the selection stays without a save", async () => {
    await expect(page.getByRole("alert")).toContainText(
      "One session can hold up to 25,000 cards. Set Maximum cards or filter by tag."
    );
    await expect(page.getByRole("button", { name: "Start 25,001 cards", exact: true })).toBeEnabled();
    expect(await events(page, "startStudy")).toHaveLength(0);
    await expect(page).toHaveURL(new RegExp(`${startPath}$`));
  });
  await test.step("When: set Maximum cards to 1 and start", async () => {
    await page.getByRole("slider", { name: "Maximum cards", exact: true }).press("ArrowRight");
    await page.getByRole("button", { name: "Start 1 card", exact: true }).click();
  });
  await test.step("Then: the first card is studied", async () => {
    await nextCard(page, "Question 0");
    expect(await events(page, "startStudy")).toHaveLength(1);
  });
});

for (const count of [1, 2]) {
  // @case PLAYWRIGHT-STUDY-SESSION-START-13 study-session-start 13 render error
  // @title Explain unreadable cards only in their own deck's study summary
  test(`PLAYWRIGHT-STUDY-SESSION-START-13 shows an unreadable card count of ${count} in this deck's summary`, async ({
    page,
  }) => {
    const summary = page.getByRole("region", { name: "0 cards in this session", exact: true });
    await test.step("Given: one or two saved Cards in this Deck have unreadable study data", async () => {
      await open(page, domain, "start-invalid", { invalidCount: String(count) });
    });
    await test.step("When: render the study-start summary", async () => {
      await expect(page.getByRole("heading", { name: "Japanese verbs", exact: true })).toBeVisible();
    });
    await test.step("Then: the summary names its unreadable Card count and disables Start without a normal empty-result explanation", async () => {
      await expect(summary.getByText("No cards held on this device.", { exact: true })).toHaveCount(0);
      await expect(summary.getByText("No cards match your filters.", { exact: true })).toHaveCount(0);
      await expect(summary.getByText(/Some saved cards could not be loaded/)).toContainText(`(${count})`);
      await expect(summary.getByRole("button", { name: "Start 0 cards", exact: true })).toBeDisabled();
    });
  });
}

for (const scope of ["other-deck", "other-owner", "unknown"]) {
  test(`PLAYWRIGHT-STUDY-SESSION-START-13 retains this deck's next review for an unreadable card with scope ${scope}`, async ({
    page,
  }) => {
    const summary = page.getByRole("region", { name: "0 cards in this session", exact: true });
    await test.step("Given: this Deck has one future review and unreadable data belongs to another Deck, another owner, or an unknown Deck", async () => {
      await open(page, domain, "start-unrelated-invalid", { invalidScope: scope });
    });
    await test.step("When: read this Deck's study-start summary", async () => {
      await expect(summary).toBeVisible();
    });
    await test.step("Then: its next review remains visible while only the global warning describes the unrelated unreadable Card", async () => {
      await expect(summary.getByText("Next review: Jul 2, 2026, 12:00 PM.", { exact: true })).toBeVisible();
      await expect(summary.getByText(/Some saved cards could not be loaded/)).toHaveCount(0);
      await expect(page.getByText(/Some saved cards could not be loaded/)).toHaveCount(1);
      await expect(page.getByText(/Some saved cards could not be loaded/)).toContainText("(1)");
      await expect(summary.getByRole("button", { name: "Start 0 cards", exact: true })).toBeDisabled();
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-START-14 study-session-start 14 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-14 autosaves a tag selected from expanded hidden choices", async ({ page }) => {
  await test.step("Given: twenty tag choices with the target initially collapsed", async () => {
    await open(page, domain, "start-many-tags");
    await page.locator("summary").click();
    await expect(page.getByRole("checkbox", { name: "Tag 19", exact: true })).toHaveCount(0);
  });
  await test.step("When: expand the additional tags and select the target", async () => {
    await page.getByRole("button", { name: /Show.*more tags/ }).click();
    await page.getByText("Tag 19", { exact: true }).click();
  });
  await test.step("Then: selection and one candidate appear and the Deck filter is saved without a Save action", async () => {
    await expect(page.getByRole("checkbox", { name: "Tag 19", exact: true })).toBeChecked();
    await expect(page.getByRole("button", { name: "Start 1 card", exact: true })).toBeEnabled();
    expect((await events(page, "editDeck")).at(-1)?.args[1]).toMatchObject({
      studyFilter: { selectedTags: ["Tag 19"] },
    });
    await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-46 study-session-start 46 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-46 shows focus and the chosen options in forced colors", async ({ page }) => {
  const any = page.getByRole("radio", { name: "Any", exact: true });
  const all = page.getByRole("radio", { name: "All", exact: true });
  const schedule = page.getByRole("checkbox", { name: "Respect review schedule" });
  // The native inputs are visually hidden, so measure the part that is drawn next to each of them.
  const drawn = (input: Locator) => controlContrast(input.locator("xpath=following-sibling::span"));
  const scheduleOff =
    await test.step("Given: the system's high contrast colors, Any selected and the review schedule off", async () => {
      await page.emulateMedia({ forcedColors: "active" });
      await open(page, domain, "start-many-tags");
      await page.locator("summary").press("Enter");
      await expect(any).toBeChecked();
      await expect(schedule).not.toBeChecked();
      return schedule.locator("..").screenshot({ animations: "disabled" });
    });
  await test.step("When: the keyboard selects All", async () => {
    await any.press("ArrowRight");
    await expect(all).toBeChecked();
    await expect(all).toBeFocused();
  });
  await test.step("Then: All shows a focus outline", async () => {
    await expect.poll(async () => (await drawn(all)).outline).toBeGreaterThanOrEqual(3);
  });
  await test.step("When: the keyboard turns the review schedule on", async () => {
    await schedule.press("Space");
    await expect(schedule).toBeChecked();
    await expect(schedule).toBeFocused();
  });
  await test.step("Then: the switch shows a focus outline and only All keeps a visible edge", async () => {
    await expect.poll(async () => (await drawn(schedule)).outline).toBeGreaterThanOrEqual(3);
    await expect.poll(async () => (await drawn(all)).edge).toBeGreaterThanOrEqual(3);
    await expect.poll(async () => (await drawn(any)).edge).toBe(1);
  });
  await test.step("When: focus leaves the switch", async () => {
    await page.keyboard.press("Tab");
    await expect(schedule).not.toBeFocused();
  });
  await test.step("Then: the switch still looks different from when it was off", async () => {
    await expect.poll(async () => (await drawn(schedule)).thumb).toBeGreaterThanOrEqual(3);
    const scheduleOn = await schedule.locator("..").screenshot({ animations: "disabled" });
    expect(scheduleOn.equals(scheduleOff)).toBe(false);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-48 study-session-start 47 interaction normal
// @title Keep the focused study tag visible on a short screen
test("PLAYWRIGHT-STUDY-SESSION-START-48 keeps each focused tag uncovered at 568 by 320 pixels", async ({ page }) => {
  const tag = (position: number) =>
    page.getByRole("checkbox", { name: `Tag ${String(position).padStart(2, "0")}`, exact: true });
  const startButton = page.getByRole("button", { name: "Start 38 cards", exact: true });
  // The checkbox itself is invisible, so test the drawn tag next to it at its center and near its corners.
  const expectUncovered = async (input: Locator) => {
    await expect(input).toBeFocused();
    await expect
      .poll(() =>
        input.locator("xpath=following-sibling::span").evaluate((chip) => {
          const { left, right, top, bottom } = chip.getBoundingClientRect();
          const points: [number, number][] = [
            [(left + right) / 2, (top + bottom) / 2],
            [left + 6, top + 6],
            [right - 6, top + 6],
            [left + 6, bottom - 6],
            [right - 6, bottom - 6],
          ];
          return points.every(([x, y]) => chip.contains(document.elementFromPoint(x, y)));
        })
      )
      .toBe(true);
  };
  await test.step("Given: a deck with 38 tags on a tall phone screen, where Start stays at the bottom", async () => {
    await page.setViewportSize({ width: 568, height: 844 });
    await open(page, domain, "start-many-tags", { tagCount: "38" });
    await expect(startButton).toBeInViewport({ ratio: 1 });
  });
  await test.step("When: the screen becomes short and the keyboard opens every tag", async () => {
    await page.setViewportSize({ width: 568, height: 320 });
    await page.locator("summary").press("Enter");
    await page.getByRole("button", { name: "Show 30 more tags", exact: true }).press("Enter");
  });
  await test.step("Then: the first added tag has focus and nothing covers it", async () => {
    await expectUncovered(tag(8));
  });
  for (let position = 9; position < 38; position++) {
    await test.step("When: Tab moves to the next tag", async () => {
      await page.keyboard.press("Tab");
    });
    await test.step("Then: that tag has focus and nothing covers it", async () => {
      await expectUncovered(tag(position));
    });
  }
  await test.step("When: Tab moves to Show fewer tags", async () => {
    await page.keyboard.press("Tab");
  });
  await test.step("Then: the focused button is on screen above the session summary", async () => {
    const fewer = page.getByRole("button", { name: "Show fewer tags", exact: true });
    await expect(fewer).toBeFocused();
    // Scrolling stops at whole pixels, so less than one pixel of the button may be outside.
    await expect(fewer).toBeInViewport({ ratio: 0.97 });
    const button = (await fewer.boundingBox())!;
    const summary = (await page.getByRole("region", { name: "38 cards in this session", exact: true }).boundingBox())!;
    expect(button.y + button.height).toBeLessThanOrEqual(summary.y);
  });
  await test.step("When: Shift+Tab moves back to the last tag and Space selects it", async () => {
    await page.keyboard.press("Shift+Tab");
    await expectUncovered(tag(37));
    await page.keyboard.press("Space");
  });
  await test.step("Then: that tag is selected and its card can be started after scrolling", async () => {
    await expect(tag(37)).toBeChecked();
    await page.getByRole("button", { name: "Start 1 card", exact: true }).click();
    await nextCard(page, "Question 37");
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-START-15 study-session-start 15 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-START-15 prevents creating a zero-candidate session", async ({ page }) => {
  await test.step("Given: existing Cards have no matching study tags", async () => {
    await open(page, domain, "start-empty");
  });
  await test.step("When: attempt the disabled Start through its keyboard shortcut", async () => {
    await page.keyboard.press("Enter");
  });
  await test.step("Then: Start remains disabled with no new session or navigation", async () => {
    await expect(page.getByRole("button", { name: "Start 0 cards", exact: true })).toBeDisabled();
    expect(await events(page, "startStudy")).toHaveLength(0);
    expect((await inspect(page)).session).toBeUndefined();
    await expect(page).toHaveURL(new RegExp(`${startPath}$`));
  });
});

// Session contracts use the real Page and actions with controlled external save responses.
// @case PLAYWRIGHT-STUDY-SESSION-10 study-session 20 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-10 confines input and notification focus to Help", async ({ page }) => {
  let before: Snapshot;
  await test.step("Given: Help is open over a dismissible notification", async () => {
    await open(page, domain, "session");
    await callScenario(page, domain, "notify");
    before = await inspect(page);
    await page.getByRole("button", { name: "Open study help" }).click();
    await expect(page.getByRole("button", { name: "Close help", exact: true })).toBeFocused();
  });
  await test.step("When: press direction and display keys while notifications change", async () => {
    for (const key of ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight", "b"]) await page.keyboard.press(key);
    await callScenario(page, domain, "dismissNotification");
    await page.keyboard.press("Tab");
    await callScenario(page, domain, "replaceNotification");
    await page.keyboard.press("Shift+Tab");
  });
  await test.step("Then: Help keeps focus and no Card, setting, or progress changes", async () => {
    await expect(page.getByRole("button", { name: "Close help", exact: true })).toBeFocused();
    const after = await inspect(page);
    expect(after.cards).toEqual(before.cards);
    expect(after.session).toEqual(before.session);
    expect(after.preferences).toEqual(before.preferences);
    expect(await events(page, "writeStudyAnswer")).toHaveLength(0);
  });
  await test.step("When: close Help", async () => {
    await page.keyboard.press("Escape");
  });
  await test.step("Then: the trigger regains focus and the remaining notification is interactive", async () => {
    await expect(page.getByRole("button", { name: "Open study help" })).toBeFocused();
    await page.getByRole("button", { name: "Dismiss notification" }).click();
    await expect(page.getByText("Replacement warning", { exact: true })).toHaveCount(0);
  });
});

for (const change of ["card", "side", "mode"] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-20 study-session 30 interaction normal
  // @title Reset scroll position on card, side and mode changes
  test(`PLAYWRIGHT-STUDY-SESSION-20 resets long-text scrolling after changing ${change}`, async ({ page }) => {
    await test.step("Given: every Card has long text and the current reading surface is scrolled away from its beginning", async () => {
      await open(page, domain, "long");
      if (change === "card") await page.getByRole("button", { name: "View mode", exact: true }).click();
      else await page.getByRole("button", { name: "Show answer", exact: true }).click();
      const surface = page.getByRole("region", {
        name: change === "card" ? "Card front text" : "Study answer",
        exact: true,
      });
      await surface.evaluate((element) => {
        element.scrollTop = 600;
      });
      await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    });
    await test.step("When: change the Card, side, or reading mode", async () => {
      if (change === "card") await page.getByRole("button", { name: "Skip", exact: true }).click();
      else {
        await page.keyboard.press("Enter");
        if (change === "mode") await page.getByRole("button", { name: "View mode", exact: true }).click();
      }
    });
    await test.step("Then: the new reading surface begins at the top, including when the next Card is also scrollable", async () => {
      if (change === "card") {
        const surface = page.getByRole("region", { name: "Card front text", exact: true });
        await expect(surface).toContainText("Second");
        expect(await surface.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
        await expect.poll(() => surface.evaluate((element) => element.scrollTop)).toBe(0);
        return;
      }
      await expect
        .poll(() =>
          page
            .locator("#frontText")
            .evaluate(
              (element) =>
                element.closest("[data-study-front-scroll]")?.scrollTop ?? element.parentElement?.scrollTop ?? -1
            )
        )
        .toBe(0);
    });
  });
}

const ratings = [
  { name: "left", key: "ArrowLeft", rating: "again", dx: -140, dy: 0 },
  { name: "down", key: "ArrowDown", rating: "hard", dx: 0, dy: 140 },
  { name: "right", key: "ArrowRight", rating: "good", dx: 140, dy: 0 },
  { name: "up", key: "ArrowUp", rating: "easy", dx: 0, dy: -140 },
] as const;
for (const input of ["button", "key", "swipe", "edge"] as const)
  for (const chosen of ratings.filter(({ name }) => input !== "edge" || name === "left" || name === "right")) {
    test(`PLAYWRIGHT-STUDY-SESSION-25 maps ${input} ${chosen.name} to ${chosen.rating}`, async ({ page }) => {
      let before: Snapshot;
      await test.step("Given: a fresh independent Card with default rating directions and successful saves", async () => {
        await open(page, domain, "session");
        before = await inspect(page);
      });
      await test.step("When: rate the Card using the chosen direction and input", async () => {
        if (input === "button") await direction(page, chosen.name).click();
        if (input === "key") await page.keyboard.press(chosen.key);
        if (input === "edge") {
          await page.getByRole("button", { name: "Show answer", exact: true }).click();
          await page.getByRole("button", { name: `Swipe ${chosen.name}`, exact: true }).click();
        }
        if (input === "swipe")
          await page.locator("#frontText").evaluate(
            (element, delta) => {
              const initial = new Touch({ identifier: 5, target: element, clientX: 250, clientY: 250 });
              const final = new Touch({
                identifier: 5,
                target: element,
                clientX: 250 + delta.dx,
                clientY: 250 + delta.dy,
              });
              element.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [initial] }));
              element.dispatchEvent(new TouchEvent("touchmove", { bubbles: true, touches: [final] }));
              element.dispatchEvent(new TouchEvent("touchend", { bubbles: true, changedTouches: [final] }));
            },
            { dx: chosen.dx, dy: chosen.dy }
          );
      });
      await test.step("Then: one matching answer and schedule reach the save boundary and only the next Card is shown", async () => {
        await nextCard(page);
        const writes = await events(page, "writeStudyAnswer");
        expect(writes).toHaveLength(1);
        expect(writes[0]?.args[0]).toMatchObject({
          rating: chosen.rating,
          cardId: cardIds[0],
          fsrs: { reps: 1, lastReviewedAt: now },
        });
        expect((await events(page, "editCard"))[0]?.args[1]).toMatchObject({ id: cardIds[0], fsrs: { reps: 1 } });
        const after = await inspect(page);
        expect(after.session?.cardOrderIds).toEqual(cardIds);
        expect(after.cards.map(({ fsrs: _ignored, ...card }) => card)).toEqual(
          before.cards.map(({ fsrs: _ignored, ...card }) => card)
        );
        await expect(page.getByTestId("swipe-feedback-direction")).toHaveAttribute(
          "data-swipe-feedback-direction",
          `cardSwipe${chosen.name[0]!.toUpperCase()}${chosen.name.slice(1)}`
        );
      });
    });
  }

for (const [key, rating] of [
  ["1", "again"],
  ["2", "hard"],
  ["3", "good"],
  ["4", "easy"],
] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-72 study-session 88 interaction normal
  // @title Rate the shown answer once with a number key
  test(`PLAYWRIGHT-STUDY-SESSION-72 rates the shown answer once with ${key} as ${rating}`, async ({ page }) => {
    await test.step("Given: the first Card's answer is open and saves succeed", async () => {
      await open(page, domain, "session");
      await page.getByRole("button", { name: "Show answer", exact: true }).click();
      await expect(page.getByRole("region", { name: "Study answer", exact: true })).toContainText("Hola");
    });
    await test.step("When: press and hold the number key", async () => {
      await page.keyboard.down(key);
    });
    await test.step("Then: the matching rating is saved and the next front is shown", async () => {
      await nextCard(page);
      const answers = await events(page, "writeStudyAnswer");
      expect(answers).toHaveLength(1);
      expect(answers[0]?.args[0]).toMatchObject({ cardId: cardIds[0], rating });
    });
    await test.step("When: reveal the next answer while the held key repeats", async () => {
      await page.getByRole("button", { name: "Show answer", exact: true }).click();
      await expect(page.getByRole("region", { name: "Study answer", exact: true })).toContainText("Second answer");
      await page.keyboard.down(key);
    });
    await test.step("Then: the next Card is not rated", async () => {
      await expect(page.getByRole("region", { name: "Study answer", exact: true })).toContainText("Second answer");
      expect((await inspect(page)).session?.currentIndex).toBe(1);
      expect(await events(page, "writeStudyAnswer")).toHaveLength(1);
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-73 study-session 89 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-73 ignores number keys until the answer is shown", async ({ page }) => {
  let before: Snapshot;
  await test.step("Given: the first Card's front", async () => {
    await open(page, domain, "session");
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    before = await inspect(page);
  });
  await test.step("When: press every number key and then reveal the answer", async () => {
    for (const key of ["1", "2", "3", "4"]) await page.keyboard.press(key);
    await page.keyboard.press("Enter");
  });
  await test.step("Then: the same Card's answer opens without a rating", async () => {
    await expect(page.getByRole("region", { name: "Study answer", exact: true })).toContainText("Hola");
    const after = await inspect(page);
    expect(after.cards).toEqual(before.cards);
    expect(after.session?.currentIndex).toBe(0);
    expect(await events(page, "writeStudyAnswer")).toHaveLength(0);
  });
});

for (const [locale, trigger, title, description] of [
  [
    "en",
    "Open study help",
    "Study controls",
    "While the answer is shown, rate Again / Hard / Good / Easy and continue",
  ],
  ["ja", "学習ヘルプを開く", "学習画面の操作", "裏面の表示中に Again / Hard / Good / Easy で回答して次へ"],
] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-74 study-session 90 render normal
  // @title List the number keys in Help
  test(`PLAYWRIGHT-STUDY-SESSION-74 lists the number keys in Help in ${locale}`, async ({ page }) => {
    await test.step("Given: an active study session", async () => {
      await open(page, domain, "session", { locale });
    });
    await test.step("When: open Help", async () => {
      await page.getByRole("button", { name: trigger, exact: true }).click();
    });
    await test.step("Then: Help names the number keys and their ratings", async () => {
      const dialog = page.getByRole("dialog", { name: title, exact: true });
      await expect(dialog.getByText("1 / 2 / 3 / 4", { exact: true })).toBeVisible();
      await expect(dialog.getByText(description, { exact: true })).toBeVisible();
    });
  });
}

for (const operation of ["reveal", "help", "leave", "slider", "autoplay", "skip"] as const) {
  test(`PLAYWRIGHT-STUDY-SESSION-26 preserves answers and memory during ${operation}`, async ({ page }) => {
    let before: Snapshot;
    await test.step("Given: an active session with navigation and non-rating controls", async () => {
      await page.clock.install({ time: now });
      await page.clock.pauseAt(now);
      await open(page, domain, "session");
      before = await inspect(page);
    });
    await test.step("When: perform the selected operation without rating", async () => {
      if (operation === "reveal") await page.getByRole("button", { name: "Show answer", exact: true }).click();
      if (operation === "help") await page.getByRole("button", { name: "Open study help" }).click();
      if (operation === "leave") await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
      if (operation === "slider") await page.getByRole("slider").fill("1");
      if (operation === "skip") await page.getByRole("button", { name: "Skip", exact: true }).click();
      if (operation === "autoplay") {
        await page.getByRole("button", { name: "Play", exact: true }).click();
        await page.clock.runFor(1001);
      }
    });
    await test.step("Then: no answer or Card mutation occurs and only movement operations advance", async () => {
      expect(await events(page, "writeStudyAnswer")).toHaveLength(0);
      expect((await inspect(page)).cards).toEqual(before.cards);
      const moved = ["slider", "skip", "autoplay"].includes(operation);
      expect((await inspect(page)).session?.currentIndex).toBe(moved ? 1 : 0);
      if (moved) await nextCard(page);
    });
  });
}

for (const operation of ["answer", "position", "abandon"] as const) {
  test(`PLAYWRIGHT-STUDY-SESSION-27 prevents conflicting inputs while ${operation} is pending`, async ({ page }) => {
    await test.step("Given: the selected regular-account save remains unresolved", async () => {
      await page.clock.install({ time: now });
      await page.clock.pauseAt(now);
      await open(page, domain, `pending-${operation}`, { abandon: operation === "abandon" ? "true" : "false" });
    });
    await test.step("When: initiate the save and repeat rating, Skip, slider, and autoplay commands", async () => {
      if (operation === "answer") await direction(page).click();
      if (operation === "position") await page.getByRole("slider").fill("1");
      if (operation === "abandon") await direction(page, "up").click();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Space");
      await page.clock.runFor(1100);
    });
    await test.step("Then: no duplicate or additional movement is requested while the controls are blocked", async () => {
      expect(await events(page, "writeStudyAnswer")).toHaveLength(operation === "answer" ? 1 : 0);
      expect(await events(page, "setStudySessionIndex")).toHaveLength(operation === "position" ? 1 : 0);
      expect(await events(page, "abandonStudySession")).toHaveLength(operation === "abandon" ? 1 : 0);
      await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeDisabled();
      await expect(page.getByRole("slider")).toBeDisabled();
      await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toHaveCount(0);
    });
    await test.step("When: the save is accepted", async () => {
      await callScenario(page, domain, "resolvePending");
    });
    await test.step("Then: the received session is usable or explicit abandonment returns to the list", async () => {
      if (operation === "abandon")
        await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
      else {
        await nextCard(page);
        await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeEnabled();
      }
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-27 study-session 37 interaction normal
// @title Block conflicting actions during a pending save
test("PLAYWRIGHT-STUDY-SESSION-27 keeps the last pending answer in saving until success", async ({ page }) => {
  await test.step("Given: a one-Card session whose answer acknowledgement is held", async () => {
    await open(page, domain, "pending-answer", { count: "1" });
  });
  await test.step("When: answer while the session becomes absent before acknowledgement", async () => {
    await direction(page).click();
  });
  await test.step("Then: saving stays on this route without premature completion", async () => {
    await expect(page.getByRole("heading", { name: "Saving…", exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${studyPath}$`));
    await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toHaveCount(0);
  });
  await test.step("When: the acknowledgement succeeds", async () => {
    await callScenario(page, domain, "resolvePending");
  });
  await test.step("Then: completion appears only after success", async () => {
    await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-71 study-session 87 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-71 returns to the deck list while the last answer is pending", async ({ page }) => {
  await test.step("Given: a one-Card session whose answer acknowledgement is held", async () => {
    await open(page, domain, "pending-answer", { count: "1" });
  });
  await test.step("When: rate the Card and choose Back to deck list", async () => {
    await direction(page).click();
    await expect(page.getByRole("heading", { name: "Saving…", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
  });
  await test.step("Then: the deck list opens with the answer submitted once", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    expect(await events(page, "writeStudyAnswer")).toHaveLength(1);
    expect(await events(page, "abandonStudySession")).toHaveLength(0);
  });
  await test.step("When: the acknowledgement succeeds", async () => {
    await callScenario(page, domain, "resolvePending");
  });
  await test.step("Then: the deck list stays open without a completion screen", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toHaveCount(0);
  });
});

for (const change of ["account", "session"] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-28 study-session 38 interaction normal
  // @title Ignore stale session completions
  test(`PLAYWRIGHT-STUDY-SESSION-28 ignores a delayed old save after changing ${change}`, async ({ page }) => {
    await test.step("Given: an answer is pending before a new account or session arrives", async () => {
      await page.clock.install({ time: now });
      await page.clock.pauseAt(now);
      await open(page, domain, "stale");
      await direction(page).click();
      await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeDisabled();
      await callScenario(page, domain, change === "account" ? "changeAccount" : "replaceRun");
      if (change === "session") {
        await nextCard(page, "Third");
        await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeDisabled();
      }
    });
    await test.step("When: the old answer fails after the replacement", async () => {
      await callScenario(page, domain, "rejectPending");
    });
    await test.step("Then: the replacement becomes usable after the old save settles without an old failure or extra movement", async () => {
      if (change === "session") {
        await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeEnabled();
        await nextCard(page, "Third");
        expect((await inspect(page)).session?.currentIndex).toBe(2);
        await expect(page.getByRole("alert")).toHaveCount(0);
      } else {
        expect((await inspect(page)).session).toBeUndefined();
        await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toHaveCount(0);
      }
    });
    if (change === "session") {
      await test.step("When: in the replacement-session case, reveal its current Card after saving unlocks", async () => {
        await page.getByRole("button", { name: "Show answer", exact: true }).click();
      });
      await test.step("Then: the replacement Card's answer is available without the old save failure", async () => {
        await expect(page.getByRole("region", { name: "Study answer", exact: true })).toContainText("Third answer");
        await expect(page.getByRole("alert")).toHaveCount(0);
      });
    }
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-29 study-session 39 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-29 returns to Decks after explicit session abandonment", async ({ page }) => {
  await test.step("Given: an unfinished session with an End session direction", async () => {
    await open(page, domain, "session", { abandon: "true" });
  });
  await test.step("When: explicitly end the session", async () => {
    await direction(page, "up").click();
  });
  await test.step("Then: the Deck list replaces the session without a completion message", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Study complete", exact: true })).toHaveCount(0);
    expect(await events(page, "abandonStudySession")).toHaveLength(1);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-30 study-session 40 interaction error
test("PLAYWRIGHT-STUDY-SESSION-30 continues after a partial answer-history failure", async ({ page }) => {
  await test.step("Given: history fails once while memory and position saves succeed", async () => {
    await open(page, domain, "partial");
  });
  await test.step("When: answer the first Card", async () => {
    await direction(page).click();
  });
  await test.step("Then: failure is visible at the received next Card without success feedback", async () => {
    await nextCard(page);
    await expect(page.getByRole("alert")).toContainText("Unable to save progress");
    await expect(page.getByTestId("swipe-feedback-direction")).toHaveCount(0);
    expect(await events(page, "writeStudyAnswer")).toHaveLength(1);
  });
  await test.step("When: answer the next Card successfully", async () => {
    await direction(page).click();
  });
  await test.step("Then: the third front and success direction appear without retrying the failed answer", async () => {
    await nextCard(page, "Third");
    expect(await events(page, "writeStudyAnswer")).toHaveLength(2);
    await expect(page.getByTestId("swipe-feedback-direction")).toHaveAttribute(
      "data-swipe-feedback-direction",
      "cardSwipeRight"
    );
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-31 study-session 41 interaction error
test("PLAYWRIGHT-STUDY-SESSION-31 preserves the next operation through a late anonymous diagnostic", async ({
  page,
}) => {
  await test.step("Given: anonymous saves are locally accepted before remote state and diagnostics arrive", async () => {
    await open(page, domain, "anonymous", { account: "anonymous" });
  });
  await test.step("When: answer before receiving the next position and start another accepted operation", async () => {
    await direction(page).click();
    await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeEnabled();
    await callScenario(page, domain, "restorePosition", 1);
    await nextCard(page);
    await direction(page).click();
    await callScenario(page, domain, "emitLateDiagnostic");
  });
  await test.step("Then: the old diagnostic leaves the current session usable and received progress controls the view", async () => {
    await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeDisabled();
    await callScenario(page, domain, "resolvePending");
    await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeEnabled();
    await nextCard(page);
    await callScenario(page, domain, "restorePosition", 2);
    await nextCard(page, "Third");
    expect(await events(page, "writeStudyAnswer")).toHaveLength(2);
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-32 study-session 42 interaction error
test("PLAYWRIGHT-STUDY-SESSION-32 displays a restored position after saving memory and history", async ({ page }) => {
  await test.step("Given: memory and history succeed while position saving fails", async () => {
    await open(page, domain, "position-failure");
  });
  await test.step("When: rate the Card and receive the failed position with restored state", async () => {
    await direction(page).click();
    await callScenario(page, domain, "restorePosition", 0);
  });
  await test.step("Then: failure and restored Card appear while accepted memory and history remain", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to save progress");
    await nextCard(page, "Hello");
    expect((await inspect(page)).cards[0]?.fsrs).toMatchObject({ reps: 1, lastReviewedAt: now });
    expect(await events(page, "writeStudyAnswer")).toHaveLength(1);
    expect(await events(page, "editCard")).toHaveLength(1);
  });
});

for (const locale of ["en", "ja"] as const)
  for (const movement of ["single", "skip", "slider"] as const) {
    // @case PLAYWRIGHT-STUDY-SESSION-33 study-session 43 interaction normal
    // @title Report total cards on completion regardless of answer count
    test(`PLAYWRIGHT-STUDY-SESSION-33 shows total target Cards after ${movement} completion in ${locale}`, async ({
      page,
    }) => {
      const total = movement === "single" ? 1 : 3;
      await test.step("Given: a one-Card or three-Card session in the selected language", async () => {
        await open(page, domain, "session", { count: String(total), locale });
      });
      await test.step("When: bypass earlier Cards without rating and rate the final Card", async () => {
        if (movement === "skip") {
          for (let index = 0; index < 2; index++)
            await page.getByRole("button", { name: locale === "en" ? "Skip" : "スキップ", exact: true }).click();
        }
        if (movement === "slider") await page.getByRole("slider").fill("2");
        await page
          .getByRole("button", { name: locale === "en" ? "Swipe right: Good" : "右へスワイプ: Good", exact: true })
          .click();
      });
      await test.step("Then: completion uses the target count, receives focus, and waits for explicit return", async () => {
        const heading = page.getByRole("heading", {
          name: locale === "en" ? "Study complete" : "学習完了",
          exact: true,
        });
        await expect(heading).toBeVisible();
        await expect(heading).toBeFocused();
        await expect(
          page.getByText(
            locale === "en" ? `Session: ${total} card${total === 1 ? "" : "s"}` : `対象カード: ${total}枚`,
            { exact: true }
          )
        ).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`${studyPath}$`));
        expect(await events(page, "writeStudyAnswer")).toHaveLength(1);
      });
      await test.step("When: return to the Deck list", async () => {
        await page
          .getByRole("button", { name: locale === "en" ? "Back to deck list" : "デッキ一覧へ戻る", exact: true })
          .click();
      });
      await test.step("Then: this Deck has no Continue action", async () => {
        await expect(page.getByRole("button", { name: /^(Continue|続きから)/ })).toHaveCount(0);
      });
    });
  }

// @case PLAYWRIGHT-STUDY-SESSION-34 study-session 44 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-34 retains the direct study URL during loading and displays late progress", async ({
  page,
}) => {
  await test.step("Given: the direct study URL has an unresolved session load", async () => {
    await open(page, domain, "loading");
  });
  await test.step("When: inspect the loading route and Deck list actions", async () => {
    await expect(page.getByRole("heading", { name: "Loading…", exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${studyPath}$`));
    await navigate(page, "/");
  });
  await test.step("Then: loading alone leaves the Start action available", async () => {
    await expect(page.getByRole("button", { name: "Study Japanese verbs", exact: true })).toBeEnabled();
  });
  await test.step("When: return to the study URL and receive a session at position two", async () => {
    await navigate(page, studyPath);
    await callScenario(page, domain, "receiveSession", 1);
  });
  await test.step("Then: the received ordered position becomes visible", async () => {
    await nextCard(page);
    await expect(page.getByRole("slider")).toHaveValue("1");
  });
});

// @case PLAYWRIGHT-STUDY-CONTROLS-27 study-session 96 interaction normal
test("PLAYWRIGHT-STUDY-CONTROLS-27 pauses autoplay while the page is hidden and resumes a full interval", async ({
  page,
}) => {
  await test.step("Given: playback started on the first card with a one-second interval", async () => {
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now);
    await open(page, domain, "session");
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await page.clock.runFor(600);
  });
  await test.step("When: the page is hidden for longer than the interval", async () => {
    await callScenario(page, domain, "setVisibility", "hidden");
    await page.clock.runFor(3000);
  });
  await test.step("Then: the session stays on the first card", async () => {
    await nextCard(page, "Hello");
    expect((await inspect(page)).session?.currentIndex).toBe(0);
  });
  await test.step("When: the page is shown again for less than the interval", async () => {
    await callScenario(page, domain, "setVisibility", "visible");
    await page.clock.runFor(900);
  });
  await test.step("Then: the first card still stays with playback selected", async () => {
    await nextCard(page, "Hello");
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
  await test.step("When: the rest of the interval passes", () => page.clock.runFor(100));
  await test.step("Then: the session moves on to the second card only", async () => {
    await nextCard(page);
    expect((await inspect(page)).session?.currentIndex).toBe(1);
  });
});

// @case PLAYWRIGHT-STUDY-CONTROLS-28 study-session 97 interaction error
test("PLAYWRIGHT-STUDY-CONTROLS-28 stops autoplay after a failed move until Play is pressed again", async ({
  page,
}) => {
  let before: Snapshot;
  await test.step("Given: autoplay has requested a move from the first card and its save is held", async () => {
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now);
    await open(page, domain, "pending-position");
    before = await inspect(page);
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await page.clock.runFor(1000);
    await expect.poll(async () => (await events(page, "setStudySessionIndex")).length).toBe(1);
  });
  await test.step("When: the save fails", async () => {
    await callScenario(page, domain, "rejectPending");
  });
  await test.step("Then: the failure is announced and playback is off", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to save");
    await expect(page.getByRole("button", { name: "Play", exact: true })).toHaveAttribute("aria-pressed", "false");
  });
  await test.step("When: Help opens and closes and several intervals pass", async () => {
    await page.getByRole("button", { name: "Open study help" }).click();
    await page.getByRole("button", { name: "Close help", exact: true }).click();
    await page.clock.runFor(5000);
  });
  await test.step("Then: no further move is requested and the preferences are unchanged", async () => {
    await nextCard(page, "Hello");
    expect(await events(page, "setStudySessionIndex")).toHaveLength(1);
    expect((await inspect(page)).preferences).toEqual(before.preferences);
  });
  await test.step("When: press Play and let the next move succeed", async () => {
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await page.clock.runFor(1000);
    await expect.poll(async () => (await events(page, "setStudySessionIndex")).length).toBe(2);
    await callScenario(page, domain, "resolvePending");
  });
  await test.step("Then: the second card follows with playback still on", async () => {
    await nextCard(page);
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-35 study-session 45 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-35 disables zero-interval autoplay while preserving manual learning", async ({
  page,
}) => {
  let before: Snapshot;
  await test.step("Given: interval zero with autoplay and playback preferences enabled", async () => {
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now);
    await open(page, domain, "zero");
    before = await inspect(page);
  });
  await test.step("When: time passes and Help is opened", async () => {
    await page.clock.runFor(120_000);
    await page.getByRole("button", { name: "Open study help" }).click();
  });
  await test.step("Then: Help explains unavailable autoplay and the position has not moved", async () => {
    await expect(page.getByRole("dialog")).toContainText("Autoplay is unavailable while the card interval is 0");
    expect((await inspect(page)).session?.currentIndex).toBe(0);
  });
  await test.step("When: close Help, press Space, and manually Skip", async () => {
    await page.getByRole("button", { name: "Close help", exact: true }).click();
    await page.locator("main").focus();
    await page.keyboard.press("Space");
  });
  await test.step("Then: zero-interval controls stay absent and preferences are unchanged", async () => {
    await expect(page.getByRole("slider")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^(Play|Pause)$/ })).toHaveCount(0);
    expect((await inspect(page)).preferences).toEqual(before.preferences);
  });
  await test.step("When: manually move to the next Card", async () => {
    await page.getByRole("button", { name: "Skip", exact: true }).click();
  });
  await test.step("Then: manual learning advances normally", async () => {
    await nextCard(page);
  });
});

for (const operation of ["answer", "position", "abandon"] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-38 study-session 48 interaction error
  // @title Release the interaction lock on failure before rollback
  test(`PLAYWRIGHT-STUDY-SESSION-38 unlocks after failed ${operation} before rollback arrives`, async ({ page }) => {
    await test.step("Given: a regular-account save is held pending", async () => {
      await open(page, domain, `pending-${operation}`, { abandon: operation === "abandon" ? "true" : "false" });
      if (operation === "answer") await direction(page).click();
      if (operation === "position") await page.getByRole("slider").fill("1");
      if (operation === "abandon") await direction(page, "up").click();
    });
    await test.step("When: the save fails before restored state arrives", async () => {
      await callScenario(page, domain, "rejectPending");
    });
    await test.step("Then: failure is visible and controls unlock immediately", async () => {
      await expect(page.getByRole("alert")).toBeVisible();
      await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeEnabled();
      await expect(page.getByRole("slider")).toBeEnabled();
    });
    await test.step("When: restored position zero subsequently arrives", async () => {
      await callScenario(page, domain, "restorePosition", 0);
    });
    await test.step("Then: the restored first Card is displayed", async () => {
      await nextCard(page, "Hello");
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-39 study-session 49 interaction error
test("PLAYWRIGHT-STUDY-SESSION-39 explains an absent session and displays late session delivery", async ({ page }) => {
  await test.step("Given: loading has finished with no session for this URL", async () => {
    await open(page, domain, "absent");
  });
  await test.step("When: inspect the unavailable state", async () => {
    await expect(page.getByRole("heading", { name: "Study session unavailable.", exact: true })).toBeVisible();
  });
  await test.step("Then: an explicit return is offered while the URL is retained", async () => {
    await expect(page.getByRole("button", { name: "Back to deck list", exact: true })).toBeEnabled();
    await expect(page).toHaveURL(new RegExp(`${studyPath}$`));
  });
  await test.step("When: a session arrives at its third Card", async () => {
    await callScenario(page, domain, "receiveSession", 2);
  });
  await test.step("Then: received Card and progress replace the unavailable explanation", async () => {
    await nextCard(page, "Third");
    await expect(page.getByRole("slider")).toHaveValue("2");
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-41 study-session 51 interaction error
test("PLAYWRIGHT-STUDY-SESSION-41 rejects answers for the prior identity after an account change", async ({ page }) => {
  await test.step("Given: a session was opened before authentication changes", async () => {
    await open(page, domain, "session");
    await callScenario(page, domain, "changeAccount");
  });
  await test.step("When: attempt a rating with the old keyboard gesture", async () => {
    await page.keyboard.press("ArrowRight");
  });
  await test.step("Then: no old Card answer reaches persistence", async () => {
    expect(await events(page, "writeStudyAnswer")).toHaveLength(0);
    expect(await events(page, "editCard")).toHaveLength(0);
  });
});

for (const locale of ["en", "ja"] as const)
  for (const sample of [
    { stability: 0.01, en: ["10 min", "1 day", "2 days", "3 days"], ja: ["10 分", "1 日", "2 日", "3 日"] },
    { stability: 1, en: ["10 min", "7 days", "12 days", "21 days"], ja: ["10 分", "7 日", "12 日", "21 日"] },
    {
      stability: 10,
      en: ["10 min", "23 days", "1.1 mths", "1.7 mths"],
      ja: ["10 分", "23 日", "1.1 か月", "1.7 か月"],
    },
    { stability: 1000, en: ["10 min", "2.8 yrs", "2.8 yrs", "2.8 yrs"], ja: ["10 分", "2.8 年", "2.8 年", "2.8 年"] },
  ]) {
    // @case PLAYWRIGHT-STUDY-SESSION-48 study-session 64 render normal
    // @title Localize review intervals from minutes through years
    // | Unit | Length | Upper bound | Precision |
    // | --- | --- | --- | --- |
    // | Minute | 1 minute | 60 | Integer, minimum 1 |
    // | Hour | 60 minutes | 24 | Integer |
    // | Day | 24 hours | 30 | Integer |
    // | Month | 30.4375 days | 12 | One decimal |
    // | Year | 365.25 days | None | One decimal |
    test(`PLAYWRIGHT-STUDY-SESSION-48 localizes scheduled rating intervals for stability ${sample.stability} in ${locale}`, async ({
      page,
    }) => {
      await test.step("Given: the schedule is enabled for a reviewed Card with an independently calculated reference interval", async () => {
        await open(page, domain, "intervals", { locale });
      });
      await test.step("When: receive the saved Card's specified memory stability", async () => {
        await callScenario(page, domain, "setSchedule", {
          state: "review",
          dueAt: now,
          lastReviewedAt: now - 10 * 86_400_000,
          stability: sample.stability,
          difficulty: 5,
          reps: 3,
          lapses: 1,
          scheduledDays: 10,
          learningSteps: 0,
        });
      });
      await test.step("Then: all four ratings display the reference values with localized short units", async () => {
        const labels = sample[locale];
        for (const [index, rating] of ["Again", "Hard", "Good", "Easy"].entries()) {
          const control = page.getByRole("button", { name: new RegExp(`: ${rating}$`) });
          await expect(control).toContainText(labels[index]!);
          await expect(control).toHaveAccessibleDescription(`${rating} ${labels[index]}`);
        }
      });
    });
  }

// @case PLAYWRIGHT-STUDY-SESSION-51 study-session 67 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-51 refreshes rating intervals when the days counted since the last review increase", async ({
  page,
}) => {
  await test.step("Given: a Card last reviewed ten days earlier at 18:00 UTC remains visible immediately before UTC midnight", async () => {
    const beforeMidnight = Date.UTC(2026, 6, 1, 23, 59, 59);
    await page.clock.install({ time: beforeMidnight });
    await page.clock.pauseAt(beforeMidnight);
    await open(page, domain, "intervals");
    await callScenario(page, domain, "setSchedule", {
      state: "review",
      dueAt: now,
      lastReviewedAt: Date.UTC(2026, 5, 21, 18),
      stability: 10,
      difficulty: 5,
      reps: 3,
      lapses: 1,
      scheduledDays: 10,
      learningSteps: 0,
    });
    await expect(direction(page, "down")).toContainText("23 days");
    await expect(direction(page)).toContainText("1.1 mths");
    await expect(direction(page, "up")).toContainText("1.7 mths");
  });
  await test.step("When: midnight arrives without any Card or focus change", async () => {
    await page.clock.runFor(1001);
  });
  await test.step("Then: intervals stay because ten days are still counted", async () => {
    await expect(direction(page, "down")).toContainText("23 days");
    await expect(direction(page, "up")).toContainText("1.7 mths");
  });
  await test.step("When: ten and a half days have passed since the last review", async () => {
    await page.clock.runFor(6 * 3_600_000);
  });
  await test.step("Then: intervals match the independent scheduler reference for eleven days", async () => {
    await expect(direction(page, "down")).toContainText("24 days");
    await expect(direction(page)).toContainText("1.1 mths");
    await expect(direction(page, "up")).toContainText("1.8 mths");
    await nextCard(page, "Hello");
  });
  await test.step("When: another 24 hours pass with the same Card still shown", async () => {
    await page.clock.runFor(86_400_000);
  });
  await test.step("Then: a second daily update occurs without answering or moving", async () => {
    await expect(direction(page, "down")).toContainText("25 days");
    await expect(direction(page)).toContainText("1.1 mths");
    await expect(direction(page, "up")).toContainText("1.9 mths");
    expect((await inspect(page)).session?.currentIndex).toBe(0);
    expect(await events(page, "writeStudyAnswer")).toHaveLength(0);
  });
});

for (const [update, scenario] of [
  ["position", "restorePosition"],
  ["replacement", "receiveSession"],
] as const) {
  // @case PLAYWRIGHT-STUDY-SESSION-65 study-session 81 interaction normal
  // @title Hide the next answer when a session update changes the Card
  test(`PLAYWRIGHT-STUDY-SESSION-65 shows the next front after a session ${update} update`, async ({ page }) => {
    const answer = page.getByRole("region", { name: "Study answer", exact: true });
    await test.step("Given: the first Card's answer is open", async () => {
      await open(page, domain, "session");
      await page.getByRole("button", { name: "Show answer", exact: true }).click();
      await expect(answer).toContainText("Hola");
    });
    await test.step("When: a session update for the same Card arrives", async () => {
      await callScenario(page, domain, scenario, 0);
    });
    await test.step("Then: its answer stays open", async () => {
      await expect(answer).toContainText("Hola");
    });
    await test.step("When: a session update that selects the second Card arrives", async () => {
      await callScenario(page, domain, scenario, 1);
    });
    await test.step("Then: the second front appears without its answer", async () => {
      await nextCard(page);
      await expect(answer).toHaveCount(0);
    });
  });
}

// @case PLAYWRIGHT-STUDY-SESSION-66 study-session 82 interaction normal
test("PLAYWRIGHT-STUDY-SESSION-66 leaves the next answer to the learner while a rating saves", async ({ page }) => {
  const answer = page.getByRole("region", { name: "Study answer", exact: true });
  await test.step("Given: the first Card's answer is open and answer saves are held", async () => {
    await open(page, domain, "pending-answer");
    await page.getByRole("button", { name: "Show answer", exact: true }).click();
    await expect(answer).toContainText("Hola");
  });
  await test.step("When: rate the first Card", async () => {
    await direction(page).click();
  });
  await test.step("Then: the second front appears without its answer before the save settles", async () => {
    await nextCard(page);
    await expect(answer).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeDisabled();
  });
  await test.step("When: reveal the second answer and let the save succeed", async () => {
    await page.getByRole("button", { name: "Second", exact: true }).click();
    await expect(answer).toContainText("Second answer");
    await callScenario(page, domain, "resolvePending");
  });
  await test.step("Then: the second answer stays open with the controls ready", async () => {
    await expect(page.getByRole("button", { name: "Skip", exact: true })).toBeEnabled();
    await expect(answer).toContainText("Second answer");
  });
});

// @case PLAYWRIGHT-STUDY-SESSION-69 study-session 85 interaction error
test("PLAYWRIGHT-STUDY-SESSION-69 offers a way out when the Deck does not exist", async ({ page }) => {
  const missingPath = "/deck/missing-deck/study";
  const heading = page.getByRole("heading", { name: "Study session unavailable.", exact: true });
  await test.step("Given: the study URL of a missing Deck is opened from an existing study session", async () => {
    await open(page, domain, "session");
    await nextCard(page, "Hello");
    await navigate(page, missingPath);
    await expect(heading).toBeVisible();
    await expect(
      page.getByText("The requested deck is unavailable or has been removed.", { exact: true })
    ).toBeVisible();
  });
  await test.step("When: choose Go back", async () => {
    await page.getByRole("button", { name: "Go back", exact: true }).click();
  });
  await test.step("Then: the previous study session returns", async () => {
    await expect(page).toHaveURL(new RegExp(`${studyPath}$`));
    await nextCard(page, "Hello");
  });
  await test.step("When: open the missing Deck again and choose Go home", async () => {
    await navigate(page, missingPath);
    await expect(heading).toBeVisible();
    await page.getByRole("button", { name: "Go home", exact: true }).click();
  });
  await test.step("Then: the Deck list opens", async () => {
    await expect(page).toHaveURL(/\/$/);
    await expect(heading).toHaveCount(0);
  });
});
