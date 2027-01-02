import { callScenario, expect, open, readEvents, test } from "./fixtures";
import type { Page } from "@playwright/test";
const launch = (page: Page, variant = "list", params: Record<string, string> = {}) =>
  open(page, "browse", variant, { account: "linked", ...params });
const command = (page: Page, name: string, arg?: unknown) => callScenario(page, "browse", name, arg);
const filters = (page: Page) => page.getByRole("button", { name: /Filters/ });

async function confirmHelloDeletion(page: Page) {
  await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete card", exact: true }).click();
}

async function expectOnlyOtherDeckCard(page: Page) {
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "No cards yet", exact: true })).toBeVisible();
  await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText("Deleted card");
  await page.getByRole("button", { name: "tango", exact: true }).click();
  await page.getByRole("button", { name: "Open cards in Other deck", exact: true }).click();
  await expect(page.getByRole("button", { name: "View Other prompt", exact: true })).toBeVisible();
}

for (const count of [1, 2]) {
  // @case PLAYWRIGHT-CARD-LIST-47 card-list 77 interaction error
  // @title Explain unreadable card counts and recovery
  test(`PLAYWRIGHT-CARD-LIST-47 unreadable cards recover progressively from ${count} excluded records`, async ({
    page,
  }) => {
    await test.step("Given: two saved cards with the specified unreadable subset", async () => {
      await launch(page);
      await command(page, "invalidCards", count);
    });
    await test.step("When: the list renders the usable subset", async () => {
      await expect(page.getByRole("article")).toHaveCount(2 - count);
    });
    await test.step("Then: unreadable data is warned about without changing saved values", async () => {
      await expect(page.getByText(/saved cards could not be loaded/)).toContainText(`(${count})`);
      await expect(page.getByRole("heading", { name: "Japanese verbs", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Add card", exact: true }).first()).toBeEnabled();
    });
    for (let remaining = count - 1; remaining >= 0; remaining--) {
      await test.step("When: another excluded record becomes readable", async () => {
        await command(page, "invalidCards", remaining);
      });
      await test.step("Then: its original card returns and the warning count falls", async () => {
        await expect(page.getByRole("article")).toHaveCount(2 - remaining);
        if (remaining === 0) await expect(page.getByText(/saved cards could not be loaded/)).toHaveCount(0);
        else await expect(page.getByText(/saved cards could not be loaded/)).toContainText(`(${remaining})`);
      });
    }
    expect(await readEvents(page)).toEqual([]);
  });
}

// @case PLAYWRIGHT-CARD-LIST-42 card-list 72 render normal
test("PLAYWRIGHT-CARD-LIST-42 displays the selected deck's card text and tags", async ({ page }) => {
  await test.step("Given: tagged cards belong to the current and another deck", async () => {
    await launch(page);
  });
  await test.step("When: the selected deck list is read", async () => {
    await expect(page.getByRole("article")).toHaveCount(5);
  });
  await test.step("Then: front text and tags belong to the selected deck", async () => {
    const first = page
      .getByRole("article")
      .filter({ has: page.getByRole("button", { name: "View Hello", exact: true }) });
    await expect(first).toContainText("Hello");
    await expect(first.getByText("A", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "View Other prompt", exact: true })).toHaveCount(0);
  });
});

for (const kind of ["add", "update-second", "remove-second", "remove-first"]) {
  // @case PLAYWRIGHT-CARD-LIST-29 card-list 50 interaction normal
  // @title Preserve the focused menu when another card changes
  test(`PLAYWRIGHT-CARD-LIST-29 row menus remain stable after ${kind}`, async ({ page }) => {
    await test.step("Given: the newest-first list has the first card's menu open", async () => {
      await launch(page);
      await page.getByRole("combobox", { name: "Sort order", exact: true }).selectOption("newest");
      await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
    });
    await test.step("When: another card changes or the menu's own card is removed", async () => {
      await command(page, "updateCards", kind);
    });
    await test.step("Then: only removal of the menu target closes its menu", async () => {
      if (kind === "remove-first") await expect(page.getByRole("menu")).toHaveCount(0);
      else {
        await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Open actions for Hello", exact: true })).toHaveAttribute(
          "aria-expanded",
          "true"
        );
      }
    });
  });
}

for (const kind of ["add", "update-second", "remove-second"]) {
  for (const target of ["View", "Edit"]) {
    test(`PLAYWRIGHT-CARD-LIST-29 keyboard focus stays on ${target} after ${kind}`, async ({ page }) => {
      const view = page.getByRole("button", { name: "View Hello", exact: true });
      const focused = target === "View" ? view : page.getByRole("menuitem", { name: "Edit", exact: true });
      await test.step("Given: the newest-first list has keyboard focus on View or on Edit in the menu of Hello", async () => {
        await launch(page);
        await page.getByRole("combobox", { name: "Sort order", exact: true }).selectOption("newest");
        await view.focus();
        if (target === "Edit") {
          await page.keyboard.press("Tab");
          await page.keyboard.press("Enter");
        }
        await expect(focused).toBeFocused();
      });
      await test.step("When: another card is added, updated or removed", async () => {
        await command(page, "updateCards", kind);
      });
      await test.step("Then: the change is shown, focus has not moved and nothing is saved", async () => {
        if (kind === "add")
          await expect(page.getByRole("button", { name: "View Added prompt", exact: true })).toBeVisible();
        else await expect(page.getByRole("button", { name: "View Second", exact: true })).toHaveCount(0);
        await expect(focused).toBeFocused();
        expect(await readEvents(page)).toEqual([]);
      });
      await test.step("When: Enter is pressed without moving focus", async () => {
        await page.keyboard.press("Enter");
      });
      await test.step("Then: the answer or the editor of Hello opens", async () => {
        if (target === "View") await expect(page.getByRole("dialog", { name: "Hello", exact: true })).toBeVisible();
        else await expect(page.getByRole("textbox", { name: "Front text", exact: true })).toHaveValue("Hello");
      });
    });
  }
}

for (const failure of [false, true]) {
  // @case PLAYWRIGHT-CARD-LIST-32 card-list 53 interaction normal
  // @case PLAYWRIGHT-CARD-LIST-34 card-list 55 interaction error
  test(`${failure ? "PLAYWRIGHT-CARD-LIST-34" : "PLAYWRIGHT-CARD-LIST-32"} filter changes retain the latest choice after pending save failure=${failure}`, async ({
    page,
  }) => {
    await test.step("Given: a card filter save can be delayed and fails only when specified", async () => {
      await launch(page);
      await command(page, "prepareFilterSave", failure);
      await filters(page).click();
    });
    await test.step("When: the user selects A then B while the first save is pending", async () => {
      await page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click();
      await page.getByRole("checkbox", { name: "B", exact: true }).locator("..").click();
      await expect(page.getByRole("checkbox", { name: "A", exact: true })).toBeChecked();
      await expect(page.getByRole("checkbox", { name: "B", exact: true })).toBeChecked();
      await command(page, "finishDelete");
    });
    await test.step("Then: the current choice stays available after the response", async () => {
      if (failure) await expect(page.getByRole("alert")).toBeVisible();
      await expect(page.getByRole("checkbox", { name: "A", exact: true })).toBeChecked();
      await expect(page.getByRole("checkbox", { name: "B", exact: true })).toBeChecked();
    });
    await test.step("When: another choice is saved and the list is revisited", async () => {
      await page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click();
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await page.getByRole("button", { name: "Open cards in Japanese verbs", exact: true }).click();
      await filters(page).click();
    });
    await test.step("Then: the last full filter is restored", async () => {
      await expect(page.getByRole("checkbox", { name: "A", exact: true })).not.toBeChecked();
      await expect(page.getByRole("checkbox", { name: "B", exact: true })).toBeChecked();
    });
  });
}

// @case PLAYWRIGHT-CARD-LIST-122 card-list 200 interaction error
test("PLAYWRIGHT-CARD-LIST-122 marks a filter that failed to save and saves the same choice again", async ({
  page,
}) => {
  const choice = page.getByRole("checkbox", { name: "A", exact: true });
  const unsaved = page.getByText("This filter has not been saved.", { exact: true });
  const saves = async () =>
    (await readEvents(page))
      .filter((event) => event.name === "editDeck")
      .map((event) => (event.args[1] as { cardFilter: unknown }).cardFilter);
  await test.step("Given: tag A is chosen and its save is rejected", async () => {
    await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
    await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
    await launch(page);
    await command(page, "prepareFilterSave", true);
    await filters(page).click();
    await choice.locator("..").click();
    await expect(unsaved).toHaveCount(0);
    await command(page, "finishDelete");
    await expect(page.getByRole("alert")).toContainText("Unable to save filters.");
  });
  await test.step("When: the notification expires", () => page.clock.runFor(4000));
  await test.step("Then: A stays chosen and is marked as not saved", async () => {
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(choice).toBeChecked();
    await expect(unsaved).toBeVisible();
  });
  await test.step("When: the list is left and opened again", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: "Open cards in Japanese verbs", exact: true }).click();
  });
  await test.step("Then: the same choice is still marked as not saved", async () => {
    await expect(page.getByRole("button", { name: "Remove A filter", exact: true })).toBeVisible();
    await expect(unsaved).toBeVisible();
  });
  await test.step("When: the choice is saved again with the keyboard", async () => {
    await page.getByRole("button", { name: "Save again", exact: true }).press("Enter");
  });
  await test.step("Then: the same choice is saved, the mark disappears and focus is on Filters", async () => {
    await expect(unsaved).toHaveCount(0);
    await expect(filters(page)).toBeFocused();
    const filter = { selectedTags: ["A"], tagAndFilter: false };
    expect(await saves()).toEqual([filter, filter]);
  });
  await test.step("When: the list is left and opened again after the save", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: "Open cards in Japanese verbs", exact: true }).click();
  });
  await test.step("Then: the saved choice is shown without the mark", async () => {
    await expect(page.getByRole("button", { name: "Remove A filter", exact: true })).toBeVisible();
    await expect(unsaved).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-CARD-LIST-30 card-list 51 interaction normal
test("PLAYWRIGHT-CARD-LIST-30 filter persistence leaves sorting and the cards available", async ({ page }) => {
  await test.step("Given: a filter save is waiting on external persistence", async () => {
    await launch(page);
    await command(page, "prepareFilterSave", false);
    await filters(page).click();
    await page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click();
  });
  await test.step("When: a different sort order is selected during the pending save", async () => {
    await page.getByRole("combobox", { name: "Sort order", exact: true }).selectOption("newest");
  });
  await test.step("Then: sorting is accepted and retains its value", async () => {
    await expect(page.getByRole("combobox", { name: "Sort order", exact: true })).toHaveValue("newest");
  });
  await test.step("When: a matching card is opened during the same save", async () => {
    await page.getByRole("button", { name: "View Hello", exact: true }).click();
  });
  await test.step("Then: its answer is shown", async () => {
    await expect(page.getByRole("dialog", { name: "Hello", exact: true })).toContainText("Hola");
  });
  await test.step("When: the answer is closed and that card is deleted during the same save", async () => {
    await page.getByRole("button", { name: "Close card", exact: true }).click();
    await confirmHelloDeletion(page);
  });
  await test.step("Then: only that card leaves the filtered list, and a card can be added", async () => {
    await expect(page.getByRole("button", { name: "View Hello", exact: true })).toHaveCount(0);
    await expect(page.getByText("3 cards", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add card", exact: true })).toBeEnabled();
  });
  await test.step("When: the filter save finishes", async () => {
    await command(page, "finishDelete");
  });
  await test.step("Then: the same cards stay under the chosen tag", async () => {
    await expect(page.getByRole("checkbox", { name: "A", exact: true })).toBeChecked();
    await expect(page.getByText("3 cards", { exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-33 card-list 54 interaction normal
test("PLAYWRIGHT-CARD-LIST-33 language and zero-result filters preserve the selected sort order", async ({ page }) => {
  await test.step("Given: newest-first sorting and tagged cards", async () => {
    await launch(page, "exclusive");
    await page.getByRole("combobox", { name: "Sort order", exact: true }).selectOption("newest");
  });
  await test.step("When: language changes and an All filter is selected", async () => {
    await command(page, "changeLanguage", "ja");
  });
  await test.step("Then: the sorting choice survives translation", async () => {
    await expect(page.getByRole("combobox", { name: "並び順", exact: true })).toHaveValue("newest");
  });
  await test.step("When: language returns and a filter with no matches is selected", async () => {
    await command(page, "changeLanguage", "en");
    await filters(page).click();
    await page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click();
    await page.getByRole("checkbox", { name: "B", exact: true }).locator("..").click();
    await page.getByRole("radio", { name: "All", exact: true }).locator("..").click();
  });
  await test.step("Then: sort order remains newest after filtering", async () => {
    await expect(page.getByRole("combobox", { name: "Sort order", exact: true })).toHaveValue("newest");
    await expect(page.getByRole("heading", { name: "No cards match the active filters", exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-CARD-LIST-45 card-list 75 interaction normal
test("PLAYWRIGHT-CARD-LIST-45 deleting the last card shows the empty list", async ({ page }) => {
  await test.step("Given: one card in the current deck and an unrelated card in another deck", async () => {
    await launch(page, "single");
  });
  await test.step("When: deletion is confirmed", () => confirmHelloDeletion(page));
  await test.step("Then: success closes confirmation and the card list becomes empty", () =>
    expectOnlyOtherDeckCard(page));
});

// @case PLAYWRIGHT-CARD-LIST-119 card-list 170 interaction normal
test("PLAYWRIGHT-CARD-LIST-119 keeps focus next to a deleted card", async ({ page }) => {
  const remove = async (name: string) => {
    await page.getByRole("button", { name: `Open actions for ${name}`, exact: true }).press("Enter");
    await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeFocused();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).press("Enter");
    await page.getByRole("button", { name: "Delete card", exact: true }).press("Enter");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
  };
  await test.step("Given: five cards are listed", () => launch(page));
  await test.step("When: Second is deleted with the keyboard", () => remove("Second"));
  await test.step("Then: the next card has focus", () =>
    expect(page.getByRole("button", { name: "View Third", exact: true })).toBeFocused());
  await test.step("When: Fifth, the last card, is deleted", () => remove("Fifth"));
  await test.step("Then: the card before it has focus", () =>
    expect(page.getByRole("button", { name: "View Fourth", exact: true })).toBeFocused());
  await test.step("When: every card that is left is deleted", async () => {
    for (const name of ["Hello", "Third", "Fourth"]) await remove(name);
  });
  await test.step("Then: the heading of the empty list has focus", async () => {
    await expect(page.getByRole("heading", { name: "No cards yet", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Japanese verbs", exact: true })).toBeFocused();
  });
});

// @case PLAYWRIGHT-CARD-LIST-46 card-list 76 interaction error
test("PLAYWRIGHT-CARD-LIST-46 deleting the last card recovers from rejection", async ({ page }) => {
  await test.step("Given: one card in the current deck and an unrelated card in another deck", async () => {
    await launch(page, "single");
    await command(page, "prepareDeleteFailure");
  });
  await test.step("When: deletion is confirmed", () => confirmHelloDeletion(page));
  await test.step("Then: rejected deletion leaves the same card available", async () => {
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("button", { name: "View Hello", exact: true })).toBeEnabled();
  });
  await test.step("When: deletion is reopened and retried", () => confirmHelloDeletion(page));
  await test.step("Then: success closes confirmation and the card list becomes empty", () =>
    expectOnlyOtherDeckCard(page));
});

for (const account of ["anonymous", "linked"]) {
  // @document integration/playwright/deck-view Deck View Playwright Integration | Check deck reading, filters, playback and navigation across cards. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-DECK-VIEW-19 deck-view 71 interaction normal
  // @title Do not start autoplay with a zero interval
  test(`PLAYWRIGHT-DECK-VIEW-19 zero-interval viewing never auto-advances for ${account}`, async ({ page }) => {
    await test.step("Given: viewing with a zero card interval", async () => {
      await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
      await launch(page, "unavailable", { page: "deck", account });
    });
    await test.step("When: time passes and Help is opened", async () => {
      await page.clock.runFor(120000);
      await page.getByRole("button", { name: "Open viewing help", exact: true }).click();
    });
    await test.step("Then: the original card remains and Help explains unavailable playback", async () => {
      await expect(page.getByRole("dialog")).toContainText("interval is 0");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
      await expect(page.getByRole("slider")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Play", exact: true })).toHaveCount(0);
    });
  });
  // @case PLAYWRIGHT-DECK-VIEW-20 deck-view 72 interaction normal
  // @title Pause autoplay while Help is open
  test(`PLAYWRIGHT-DECK-VIEW-20 Help suspends automatic viewing and resumes the interval for ${account}`, async ({
    page,
  }) => {
    await test.step("Given: positive-interval viewing is playing", async () => {
      await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
      await launch(page, "list", { page: "deck", account, interval: "2" });
      await page.getByRole("button", { name: "Play", exact: true }).click();
    });
    await test.step("When: Help remains open longer than the interval", async () => {
      await page.getByRole("button", { name: "Open viewing help", exact: true }).click();
      await page.clock.runFor(4000);
    });
    await test.step("Then: the original card is retained under the modal", async () => {
      await expect(page.getByRole("dialog")).toBeVisible();
    });
    await test.step("When: Help closes and one full interval elapses", async () => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
      await page.clock.runFor(2000);
    });
    await test.step("Then: the next card appears with playback still selected", async () => {
      await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
      await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    });
  });
}

// @case PLAYWRIGHT-DECK-VIEW-17 deck-view 69 interaction normal
test("PLAYWRIGHT-DECK-VIEW-17 Help describes viewing actions and blocks background shortcuts", async ({ page }) => {
  await test.step("Given: the first card is open in Deck View", async () => {
    await launch(page, "list", { page: "deck" });
  });
  const before = await command(page, "getPreviewState");
  await test.step("When: Help opens and background navigation shortcuts are pressed", async () => {
    await page.getByRole("button", { name: "Open viewing help", exact: true }).click();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
  });
  await test.step("Then: viewing guidance stays open and describes Back without a study session", async () => {
    await expect(page.getByRole("dialog")).toContainText("Left");
    await expect(page.getByRole("dialog")).toContainText("Right");
    await expect(page.getByRole("dialog")).toContainText("Back to deck list buttonReturn to the deck list");
    await expect(page.getByRole("dialog")).not.toContainText("study session");
  });
  await test.step("When: Help is dismissed with Escape", async () => {
    await page.keyboard.press("Escape");
  });
  await test.step("Then: the Help trigger regains focus and the card and preferences are unchanged", async () => {
    await expect(page.getByRole("button", { name: "Open viewing help", exact: true })).toBeFocused();
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
    expect(await command(page, "getPreviewState")).toBe(before);
  });
});

for (const language of ["en", "ja"]) {
  // @case PLAYWRIGHT-DECK-VIEW-18 deck-view 70 interaction normal
  // @title Edit the card currently in view
  test(`PLAYWRIGHT-DECK-VIEW-18 the current edit link is keyboard accessible on a narrow ${language} screen`, async ({
    page,
  }) => {
    await test.step("Given: Deck View on a narrow screen in the selected language", async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await launch(page, "list", { page: "deck", language });
    });
    const name = language === "en" ? "Edit card" : "カードを編集";
    await test.step("When: the edit link is focused and activated", async () => {
      await page.getByRole("link", { name, exact: true }).focus();
      await page.keyboard.press("Enter");
    });
    await test.step("Then: the currently viewed card editor opens", async () => {
      await expect(page).toHaveURL(/\/card\/browse-card-0\/edit$/);
    });
  });
}

// @case PLAYWRIGHT-DECK-VIEW-11 deck-view 63 interaction error
test("PLAYWRIGHT-DECK-VIEW-11 a missing deck offers recovery without any card controls", async ({ page }) => {
  await test.step("Given: a URL identifying an unavailable deck", async () => {
    await launch(page, "list", { page: "deck", missing: "true" });
  });
  await test.step("When: the missing-deck screen is read", async () => {
    await expect(page.getByRole("heading", { name: "Deck not found", exact: true })).toBeVisible();
  });
  await test.step("Then: card controls are absent and returning home preserves other data", async () => {
    await expect(page.getByRole("slider")).toHaveCount(0);
    await page.getByRole("button", { name: "Go home", exact: true }).click();
    await expect(page.getByRole("article")).toHaveCount(2);
    expect(await readEvents(page)).toEqual([]);
  });
});

for (const back of [false, true]) {
  // @case PLAYWRIGHT-DECK-VIEW-16 deck-view 68 interaction normal
  // @title Ignore vertical keys and drags while browsing
  test(`PLAYWRIGHT-DECK-VIEW-16 vertical arrows and gestures do not rate or move the ${back ? "answer" : "front"}`, async ({
    page,
  }) => {
    await test.step("Given: Deck View with study direction assignments still enabled", async () => {
      await launch(page, "list", { page: "deck" });
      if (back) await page.getByRole("button", { name: "Card front", exact: true }).click();
    });
    const before = await command(page, "getPreviewState");
    await test.step("When: vertical keys and drag gestures are performed", async () => {
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowDown");
      const body = back
        ? page.getByRole("region", { name: "Card answer", exact: true })
        : page.getByRole("button", { name: "Card front", exact: true });
      const box = await body.boundingBox();
      if (!box) throw new Error("Card body missing");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 100, { steps: 8 });
      await page.mouse.up();
    });
    await test.step("Then: card side, position and learning data remain unchanged", async () => {
      await expect(
        page.getByRole(back ? "region" : "button", { name: back ? "Card answer" : "Card front", exact: true })
      ).toContainText(back ? "Hola" : "Hello");
      expect(await command(page, "getPreviewState")).toBe(before);
      expect(await readEvents(page)).toEqual([]);
    });
  });
}

// @case PLAYWRIGHT-DECK-VIEW-15 deck-view 67 interaction normal
test("PLAYWRIGHT-DECK-VIEW-15 answer links and task status preserve the current side", async ({ page }) => {
  await test.step("Given: a card answer containing a reference link and a task checkbox", async () => {
    await launch(page, "interactive", { page: "deck" });
    await page.getByRole("button", { name: "Card front", exact: true }).click();
  });
  const before = await command(page, "getPreviewState");
  await test.step("When: the answer's reference link is activated", async () => {
    await page.getByRole("link", { name: "Reference", exact: true }).click();
  });
  await test.step("Then: the link fragment changes and the answer remains open", async () => {
    await expect(page).toHaveURL(/#reference$/);
    await expect(page.getByRole("region", { name: "Card answer", exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox")).toBeDisabled();
    await expect(page.getByRole("button", { name: "Open card actions", exact: true })).toHaveCount(0);
    await expect(page.getByRole("slider", { name: "Viewing progress", exact: true })).toBeVisible();
    expect(await command(page, "getPreviewState")).toBe(before);
  });
});

// @case PLAYWRIGHT-DECK-VIEW-39 deck-view 81 interaction normal
test("PLAYWRIGHT-DECK-VIEW-39 selecting answer text with the mouse keeps the same answer", async ({ page }) => {
  const answer = page.getByRole("region", { name: "Card answer", exact: true });
  const selectedText = () => page.evaluate(() => window.getSelection()!.toString());
  // The code is one long string, so a slice of its text node gives the exact place of a few letters.
  const placeOf = (start: number, end: number) =>
    answer.locator("pre").evaluate(
      (element, { start, end }) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node !== null && !node.textContent!.includes("wide-code")) node = walker.nextNode();
        const range = document.createRange();
        range.setStart(node!, start);
        range.setEnd(node!, end);
        const { left, right, top, height } = range.getBoundingClientRect();
        return { left, right, y: top + height / 2, text: range.toString() };
      },
      { start, end }
    );
  await test.step("Given: the first of two cards shows a highlighted code answer", async () => {
    await launch(page, "wide-code", { page: "deck" });
    await page.getByRole("button", { name: "Card front", exact: true }).click();
    await expect(answer.locator("pre")).toBeVisible();
  });
  for (const { size, start, end } of [
    { size: "one letter", start: 30, end: 31 },
    { size: "fifteen letters", start: 1, end: 16 },
  ]) {
    const place = await placeOf(start, end);
    await test.step(`When: the mouse drags left to right across ${size} of the code`, async () => {
      await page.mouse.move(place.left + 1, place.y);
      await page.mouse.down();
      await page.mouse.move(place.right - 1, place.y, { steps: 5 });
      await page.mouse.up();
    });
    await test.step("Then: those letters stay selected on the same answer", async () => {
      expect(await selectedText()).toBe(place.text);
      await expect(answer).toContainText("wide-code");
      await expect(page.getByRole("slider", { name: "Viewing progress", exact: true })).toHaveValue("0");
    });
  }
  const unselected = await placeOf(40, 41);
  await test.step("When: unselected code is clicked", () => page.mouse.click(unselected.left + 1, unselected.y));
  await test.step("Then: the selection is gone and the same card's front returns", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Hello");
    await expect(answer).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-DECK-VIEW-38 deck-view 91 interaction normal
test("PLAYWRIGHT-DECK-VIEW-38 arrow keys scroll a focused wide code block instead of changing the card", async ({
  page,
}) => {
  const answer = page.getByRole("region", { name: "Card answer", exact: true });
  const code = answer.locator("pre");
  const scrollLeft = () => code.evaluate((element) => element.scrollLeft);
  await test.step("Given: the first of two cards shows a code answer wider than a 390x844 screen", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await launch(page, "wide-code", { page: "deck" });
    await page.getByRole("button", { name: "Card front", exact: true }).click();
  });
  await test.step("When: the code block is focused and ArrowRight is pressed", async () => {
    await code.focus();
    await expect(code).toBeFocused();
    await code.evaluate((element) =>
      element.addEventListener("scrollend", () => element.setAttribute("data-scroll-ended", ""), { once: true })
    );
    await page.keyboard.press("ArrowRight");
  });
  await test.step("Then: the code scrolls right and keeps focus on the same answer", async () => {
    // Chromium animates a key's 40 pixels, and a key pressed before the animation ends can be lost.
    await expect(code).toHaveAttribute("data-scroll-ended");
    expect(await scrollLeft()).toBe(40);
    await expect(code).toBeFocused();
  });
  await test.step("When: ArrowLeft is pressed on the scrolled code block", () => page.keyboard.press("ArrowLeft"));
  await test.step("Then: the code scrolls back without leaving the answer", async () => {
    await expect.poll(scrollLeft).toBe(0);
    await expect(code).toBeFocused();
  });
  await test.step("When: the answer outside the code block receives ArrowRight", async () => {
    await answer.focus();
    await page.keyboard.press("ArrowRight");
  });
  await test.step("Then: the next card's front appears", () =>
    expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second"));
});

// @case PLAYWRIGHT-DECK-VIEW-25 deck-view 77 interaction normal
test("PLAYWRIGHT-DECK-VIEW-25 body shortcuts preserve native toolbar and answer scrolling actions", async ({
  page,
}) => {
  await test.step("Given: Deck View with playback and a long answer", async () => {
    await launch(page, "reading", { page: "deck", account: "anonymous" });
  });
  await test.step("When: the body receives Enter, Space and b", async () => {
    await page.locator("main").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("region", { name: "Card answer", exact: true })).toBeVisible();
    await page.locator("main").focus();
    await page.keyboard.press(" ");
    await page.locator("main").focus();
    await page.keyboard.press("b");
  });
  await test.step("Then: the answer is open and playback is selected", async () => {
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  });
  await test.step("When: the focused answer scroll area receives Space", async () => {
    const answer = page.getByRole("region", { name: "Card answer", exact: true });
    await answer.focus();
    await page.keyboard.press(" ");
  });
  await test.step("Then: Space scrolls the answer without pausing playback or flipping it", async () => {
    await expect
      .poll(() =>
        page.getByRole("region", { name: "Card answer", exact: true }).evaluate((element) => element.scrollTop)
      )
      .toBeGreaterThan(0);
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  });
  await test.step("When: the playback progress input receives its standard arrow key", async () => {
    const progress = page.getByRole("slider", { name: "Viewing progress", exact: true });
    await progress.focus();
    await progress.press("ArrowRight");
  });
  await test.step("Then: the next card appears through the range input without an extra flip", async () => {
    await expect(page.getByRole("button", { name: "Card front", exact: true })).toContainText("Second");
    expect(await readEvents(page)).toEqual([]);
  });
});
