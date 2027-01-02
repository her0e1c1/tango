import type { Locator, Page } from "@playwright/test";
import Papa from "papaparse";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { callScenario, expect, open, test } from "./fixtures";
import { controlContrast } from "./contrast";

const deckName = "Japanese verbs";
const otherName = "Other deck";
const launch = (page: Page, variant = "list", params: Record<string, string> = {}) =>
  open(page, "decks", variant, params);
const inspect = (page: Page) => callScenario(page, "decks", "inspect");
const csvFile = (text = "front,back,,key-1\n", name = "deck.csv") => ({
  name,
  mimeType: "text/csv",
  buffer: Buffer.from(text),
});

async function expectContinuePending(page: Page) {
  const first = page.getByRole("button", { name: `Continue ${deckName}`, exact: true });
  const other = page.getByRole("button", { name: `Continue ${otherName}`, exact: true });
  await expect(first).toBeDisabled();
  await expect(first).toHaveAttribute("aria-busy", "true");
  await expect(first).toHaveAccessibleDescription("Resuming study…");
  await expect(other).toBeDisabled();
  await expect(page.getByRole("button", { name: `Open cards in ${deckName}`, exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: `Open cards in ${otherName}`, exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Add", exact: true })).toBeEnabled();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  expect((await inspect(page)) as unknown).toMatchObject({ touchedDecks: ["contract-deck"] });
}

// @case PLAYWRIGHT-DECK-LIST-01 deck-list 1 interaction normal
// @case PLAYWRIGHT-DECK-LIST-02 deck-list 2 interaction normal
// @case PLAYWRIGHT-DECK-LIST-11 deck-list 11 interaction normal
// @case PLAYWRIGHT-DECK-LIST-12 deck-list 12 interaction normal
test("PLAYWRIGHT-DECK-LIST-01 PLAYWRIGHT-DECK-LIST-02 PLAYWRIGHT-DECK-LIST-11 PLAYWRIGHT-DECK-LIST-12 Add navigation and keyboard focus", async ({
  page,
}) => {
  await test.step("Given: a populated deck list", async () => {
    await launch(page);
  });
  const add = page.getByRole("button", { name: "Add", exact: true });
  await test.step("When: Enter opens Add and arrow keys move to import", async () => {
    await add.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Create deck" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
  });
  await test.step("Then: Escape closes without navigating and restores focus", async () => {
    await expect(page.getByRole("menuitem", { name: "Import decks" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(add).toBeFocused();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
  });
  await test.step("When: creation is selected", async () => {
    await add.click();
    await page.getByRole("menuitem", { name: "Create deck" }).click();
  });
  await test.step("Then: the creation route has a name input", async () => {
    await expect(page.getByRole("heading", { name: "Create deck", exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toBeVisible();
  });
  await test.step("When: returning and choosing import", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await add.click();
    await page.getByRole("menuitem", { name: "Import decks" }).click();
  });
  await test.step("Then: import opens with an enabled file input", async () => {
    await expect(page.getByRole("heading", { name: "Add a deck" })).toBeVisible();
    await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
  });
});

// @case PLAYWRIGHT-DECK-LIST-03 deck-list 3 render normal
test("PLAYWRIGHT-DECK-LIST-03 Japanese controls retain user deck names", async ({ page }) => {
  const setup = await test.step("Given: Japanese is selected", async () => ({ variant: "list", language: "ja" }));
  await test.step("When: the deck list is displayed", async () => {
    await launch(page, setup.variant, { language: setup.language });
  });
  await test.step("Then: fixed labels translate and names do not", async () => {
    await expect(page.getByRole("heading", { name: "デッキ", exact: true })).toBeVisible();
    await expect(page.getByRole("article", { name: deckName })).toContainText(deckName);
    await expect(page.getByRole("button", { name: `${deckName}を学習`, exact: true })).toBeVisible();
    await page.getByRole("button", { name: "追加", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: "デッキを作成" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "デッキをインポート" })).toBeVisible();
  });
});

// @case PLAYWRIGHT-DECK-LIST-96 deck-list 98 render normal
test("PLAYWRIGHT-DECK-LIST-96 Numbered deck names follow their numbers and the app language", async ({ page }) => {
  const names = () =>
    page.getByRole("article").evaluateAll((rows) => rows.map((row) => row.getAttribute("aria-label")));
  await test.step("Given: a System-language user whose unstudied decks have English and Japanese names with and without lesson numbers", async () => {
    await launch(page, "numbered-names", { language: "system" });
  });
  await test.step("When: the deck list is displayed in English", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
  });
  await test.step("Then: the English and the Japanese lessons each run 1, 2 and 10", async () => {
    await expect
      .poll(names)
      .toEqual(["Lesson 1", "Lesson 2", "Lesson 10", "一般", "亜熱帯", "第1課", "第2課", "第10課"]);
  });
  await test.step("When: the app language changes to Japanese", async () => {
    await callScenario(page, "decks", "setBrowserLanguage", "ja-JP");
    await expect(page.getByRole("heading", { name: "デッキ", exact: true })).toBeVisible();
  });
  await test.step("Then: Japanese words without numbers follow the Japanese order", async () => {
    await expect
      .poll(names)
      .toEqual(["Lesson 1", "Lesson 2", "Lesson 10", "亜熱帯", "一般", "第1課", "第2課", "第10課"]);
  });
});

// @case PLAYWRIGHT-DECK-LIST-05 deck-list 5 render normal
test("PLAYWRIGHT-DECK-LIST-05 Empty results keep all creation choices available", async ({ page }) => {
  await test.step("Given: no decks and completed bootstrap", async () => {
    await launch(page, "empty");
  });
  await test.step("When: the list and Add menu are displayed", async () => {
    await expect(page.getByText("0 decks", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No decks yet" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create deck", exact: true })).toBeEnabled();
    await expect(
      page
        .getByRole("region", { name: "No decks yet", exact: true })
        .getByRole("button", { name: "Import decks", exact: true })
    ).toBeEnabled();
    await page.getByRole("button", { name: "Add", exact: true }).click();
  });
  await test.step("Then: both Add choices are enabled", async () => {
    await expect(page.getByRole("menuitem", { name: "Create deck" })).toBeEnabled();
    await expect(page.getByRole("menuitem", { name: "Import decks" })).toBeEnabled();
  });
});

// @case PLAYWRIGHT-DECK-LIST-13 deck-list 13 render normal
test("PLAYWRIGHT-DECK-LIST-13 Pending sample bootstrap is not an empty result", async ({ page }) => {
  const variant = await test.step("Given: sample creation is waiting on external I/O", async () => "checking");
  await test.step("When: the deck list is displayed", async () => {
    await launch(page, variant);
  });
  await test.step("Then: checking is shown without a confirmed empty message", async () => {
    await expect(page.getByText("Checking for sample deck…")).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Checking for sample deck…" })).toHaveText(
      "Checking for sample deck…"
    );
    await expect(page.getByRole("heading", { name: "No decks yet" })).toHaveCount(0);
  });
});

for (const action of ["Retry", "Create deck", "Import decks"]) {
  // @case PLAYWRIGHT-DECK-LIST-14 deck-list 14 interaction error
  // @title Offer recovery from an initial data failure
  test(`PLAYWRIGHT-DECK-LIST-14 Bootstrap failure recovery: ${action}`, async ({ page }) => {
    await test.step("Given: sample bootstrap has failed and the list alone reports it", async () => {
      await launch(page, "bootstrap-failure");
      await expect(page.getByRole("heading", { name: "Unable to load sample deck" })).toBeVisible();
      await expect(page.getByRole("alert").filter({ hasText: "Unable to load sample deck" })).toBeVisible();
      // A notification would close by itself, so check at once instead of waiting for the count.
      expect(await page.getByRole("alert").count()).toBe(1);
    });
    await test.step("When: a recovery action is selected", async () => {
      await page
        .getByRole("alert", { name: "Unable to load sample deck", exact: true })
        .getByRole("button", { name: action, exact: true })
        .click();
    });
    await test.step("Then: the requested recovery route or sample is usable", async () => {
      if (action === "Retry") {
        await expect(page.getByRole("button", { name: "Study Sample Deck" })).toBeEnabled();
        await expect(page.getByRole("heading", { name: "Unable to load sample deck" })).toHaveCount(0);
        await page.getByRole("button", { name: "Study Sample Deck" }).click();
        await expect(page.getByRole("heading", { name: "Sample Deck", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: /Start .* cards/ })).toBeEnabled();
      } else {
        await expect(
          page.getByRole("heading", { name: action === "Create deck" ? "Create deck" : "Add a deck", exact: true })
        ).toBeVisible();
      }
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-06 deck-list 6 render normal
// @title Explain review and new card counts
test("PLAYWRIGHT-DECK-LIST-06 Review counts and their explanation use all loaded decks", async ({ page }) => {
  await test.step("Given: two due and three new cards in the first deck", async () => {
    await launch(page, "review");
  });
  await test.step("When: the count explanation is opened", async () => {
    await expect(
      page.getByRole("article", { name: deckName }).getByText("2 due · 3 new", { exact: true })
    ).toBeVisible();
    await page.getByText("About counts", { exact: true }).click();
  });
  await test.step("Then: totals and the source of counts are visible", async () => {
    await expect(page.getByText("2 due · 4 new", { exact: true })).toBeVisible();
    await expect(page.getByText("Counts use data currently held on this device and saved filters.")).toBeVisible();
  });
});

for (const [menu, firstItem, disclosure] of [
  ["Add", "Create deck", "About counts"],
  [`Open actions for ${deckName}`, "View", "No due or new cards"],
] as const) {
  // @case PLAYWRIGHT-DECK-LIST-95 deck-list 97 interaction normal
  // @title Continue to the next disclosure when Tab closes an actions menu
  test(`PLAYWRIGHT-DECK-LIST-95 Tab from the open ${menu} menu reaches ${disclosure}`, async ({ page }) => {
    const trigger = page.getByRole("button", { name: menu, exact: true });
    const next = page.getByText(disclosure, { exact: true });
    await test.step("Given: Tab from the closed menu button reaches the disclosure", async () => {
      await launch(page, "future");
      await trigger.focus();
      await page.keyboard.press("Tab");
      await expect(next).toBeFocused();
    });
    await test.step("When: the menu is opened with Enter and left with Tab", async () => {
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menuitem", { name: firstItem, exact: true })).toBeFocused();
      await page.keyboard.press("Tab");
    });
    await test.step("Then: the menu closes and the same disclosure receives focus", async () => {
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(next).toBeFocused();
    });
  });
}

for (const reason of ["no-held", "no-matches", "future"] as const) {
  test(`PLAYWRIGHT-DECK-LIST-15 Explain zero review cards: ${reason}`, async ({ page }) => {
    await test.step("Given: a deck with the corresponding zero-review reason", async () => {
      await launch(page, reason);
    });
    const row = page.getByRole("article", { name: deckName });
    const message =
      reason === "no-held"
        ? "No cards held on this device"
        : reason === "no-matches"
          ? "No cards match saved filters"
          : "Next review: Jul 2, 2026, 12:00 PM";
    await test.step("When: the reason disclosure is opened", async () => {
      await expect(row.getByText(message, { exact: true })).toBeHidden();
      await row.getByText("No due or new cards", { exact: true }).click();
    });
    await test.step("Then: the specific explanation and the deck's next action remain available", async () => {
      await expect(row.getByText(message, { exact: true })).toBeVisible();
      await expect(
        row.getByRole("button", {
          name: reason === "no-held" ? `Add cards to ${deckName}` : `Study ${deckName}`,
          exact: true,
        })
      ).toBeEnabled();
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-15 deck-list 15 interaction normal
// @title Explain why no cards are due
test("PLAYWRIGHT-DECK-LIST-15 Distinguish new cards from waiting for a review", async ({ page }) => {
  await test.step("Given: new cards and a separate future-review deck", async () => {
    await launch(page, "zero-review");
  });
  await test.step("When: the future review reason is expanded", async () => {
    await page.getByRole("article", { name: otherName }).getByText("No due or new cards").click();
  });
  await test.step("Then: fresh and future-review cards offer different actions", async () => {
    const fresh = page.getByRole("article", { name: deckName });
    await expect(fresh.getByText("0 due · 5 new", { exact: true })).toBeVisible();
    await expect(fresh.getByRole("button", { name: `Study new cards in ${deckName}` })).toBeEnabled();
    const waiting = page.getByRole("article", { name: otherName });
    await expect(waiting.getByText(/Next review:/)).toBeVisible();
    await expect(waiting.getByRole("button", { name: `Study new cards in ${otherName}` })).toHaveCount(0);
  });
});

for (const [name, button, count] of [
  [deckName, `Review ${deckName}`, "Start 5 cards"],
  [otherName, `Study new cards in ${otherName}`, "Start 1 card"],
]) {
  test(`PLAYWRIGHT-DECK-LIST-16 PLAYWRIGHT-DECK-LIST-18 PLAYWRIGHT-DECK-LIST-19 Study targets ${name}`, async ({
    page,
  }) => {
    await test.step("Given: due and new cards belong to distinct decks", async () => {
      await launch(page, "review");
    });
    await test.step("When: the primary study action is selected", async () => {
      await page.getByRole("button", { name: button!, exact: true }).click();
    });
    await test.step("Then: only the selected deck's study setup is opened", async () => {
      await expect(page.getByRole("heading", { name: name!, exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: count!, exact: true })).toBeEnabled();
      await expect(page.getByRole("slider", { name: "Viewing progress" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Card front" })).toHaveCount(0);
      expect((await inspect(page)) as unknown).toMatchObject({ studyRequests: [] });
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-18 deck-list 18 interaction normal
// @title Open study independently of browsing
test("PLAYWRIGHT-DECK-LIST-18 Primary study does not activate the card-list row", async ({ page }) => {
  await test.step("Given: a deck with 24 held cards", async () => {
    await launch(page, "study-without-opening");
  });
  const historyLength = await page.evaluate(() => history.length);
  await test.step("When: the Study button is selected", async () => {
    await expect(page.getByText("24 cards", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: `Study ${deckName}`, exact: true }).click();
  });
  await test.step("Then: study setup is shown without the Card List", async () => {
    await expect(page.getByRole("heading", { name: deckName, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start 10 cards" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Add card", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => history.length)).toBe(historyLength + 1);
  });
});

for (const [variant, cardCount, total, position] of [
  ["active", 5, 5, 3],
  ["position", 8, 3, 2],
  ["unknown-time", 2, 2, 2],
] as const) {
  // @case PLAYWRIGHT-DECK-LIST-09 deck-list 9 render normal
  // @title List active and unstarted decks together
  // @case PLAYWRIGHT-DECK-LIST-17 deck-list 17 render normal
  // @title Display study position
  test(`PLAYWRIGHT-DECK-LIST-09 PLAYWRIGHT-DECK-LIST-17 Study position: ${variant}`, async ({ page }) => {
    const prepared = await test.step("Given: an active session and an unstarted deck", async () => variant);
    await test.step("When: the deck list is displayed", async () => {
      await launch(page, prepared);
    });
    await test.step("Then: position, card counts, and accessible description are distinct", async () => {
      await expect(page.getByRole("region", { name: "Decks", exact: true }).getByRole("article")).toHaveCount(2);
      const active = page.getByRole("article", { name: deckName });
      await expect(active.getByText(`${cardCount} cards`, { exact: true })).toBeVisible();
      await expect(active.getByText(`Studying · Card ${position} of ${total}`, { exact: true })).toBeVisible();
      await expect(active.getByRole("button", { name: `Open cards in ${deckName}` })).toHaveAccessibleDescription(
        `${cardCount} cards Studying · Card ${position} of ${total}`
      );
      await expect(active.getByRole("button", { name: `Continue ${deckName}` })).toBeVisible();
      await expect(active.getByRole("progressbar")).toHaveCount(0);
      await expect(active.getByText("math", { exact: true })).toHaveCount(0);
      await expect(active.getByText(/Last studied|Last review/)).toHaveCount(0);
      const other = page.getByRole("article", { name: otherName });
      await expect(other.getByText(/Studying ·/)).toHaveCount(0);
      await expect(other.getByRole("button", { name: `Study ${otherName}`, exact: true })).toBeVisible();
    });
  });
}

for (const [language, cardCount, studyPosition, continueName, spokenPosition] of [
  ["en", "1,500 cards", "Studying · Card 2 of 1,500", `Continue ${deckName}`, "2 of 1,500"],
  ["ja", "1,500枚", "学習中 2 / 1,500枚目", `${deckName}の学習を続ける`, "1,500枚中2枚目"],
] as const) {
  // @case PLAYWRIGHT-DECK-LIST-102 deck-list 101 interaction normal
  // @title Group the digits of a large deck's card count and study position
  test(`PLAYWRIGHT-DECK-LIST-102 A deck of 1,500 cards groups its digits while it is listed and studied: ${language}`, async ({
    page,
  }) => {
    await test.step("Given: a study of 1,500 cards that stopped at the second card", () =>
      launch(page, "large-deck", { language }));
    const active = page.getByRole("article", { name: deckName });
    await test.step("When: the deck list is displayed", () => expect(active).toBeVisible());
    await test.step("Then: the card count and the study position read 1,500", async () => {
      await expect(active.getByText(cardCount, { exact: true })).toBeVisible();
      await expect(active.getByText(studyPosition, { exact: true })).toBeVisible();
    });
    await test.step("When: the study is continued", () =>
      active.getByRole("button", { name: continueName, exact: true }).click());
    await test.step("Then: the visible and the spoken position read 1,500 too", async () => {
      await expect(page.getByText("2 / 1,500", { exact: true })).toBeVisible();
      await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", spokenPosition);
    });
  });
}

for (const operation of ["View", "Edit", "Study history", "Open cards", "Continue", "Restart", "Delete"] as const) {
  test(`PLAYWRIGHT-DECK-LIST-04 PLAYWRIGHT-DECK-LIST-08 PLAYWRIGHT-DECK-LIST-19 Targeted operation: ${operation}`, async ({
    page,
  }) => {
    await test.step("Given: distinct decks and an active session in the selected deck", async () => {
      await launch(page, "active");
    });
    const selected = deckName;
    await test.step("When: the selected deck's operation is chosen", async () => {
      if (operation === "Open cards") await page.getByRole("button", { name: `Open cards in ${selected}` }).click();
      else if (operation === "Continue") await page.getByRole("button", { name: `Continue ${selected}` }).click();
      else {
        await page.getByRole("button", { name: `Open actions for ${selected}` }).click();
        await page.getByRole("menuitem", { name: operation, exact: true }).click();
      }
    });
    await test.step("Then: the operation uses the target deck and does not start a new session", async () => {
      if (operation === "View") {
        await expect(page.getByRole("button", { name: "Card front" })).toContainText("Hello");
        await expect(page.getByText("Other prompt", { exact: true })).toHaveCount(0);
        await expect(page.getByRole("slider", { name: "Viewing progress" })).toHaveAttribute(
          "aria-valuetext",
          "1 of 5"
        );
      } else if (operation === "Edit") {
        await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(selected);
        await expect(page.getByRole("combobox", { name: "Display format" })).toHaveValue("math");
      } else if (operation === "Study history") {
        await expect(page.getByRole("heading", { name: "Study history", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "30 days", exact: true })).toBeVisible();
      } else if (operation === "Open cards") {
        await expect(page.getByRole("heading", { level: 1, name: selected, exact: true })).toBeVisible();
        await expect(page.getByText("Hello", { exact: true }).first()).toBeVisible();
        await expect(page.getByText("Other prompt", { exact: true })).toHaveCount(0);
      } else if (operation === "Continue") {
        await expect(page.getByRole("button", { name: "Third", exact: true })).toBeVisible();
        expect((await inspect(page)) as unknown).toMatchObject({ touchedDecks: ["contract-deck", "contract-deck"] });
      } else if (operation === "Restart") {
        await expect(page.getByRole("heading", { name: selected, exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Start 5 cards" })).toBeEnabled();
      } else {
        await expect(page.getByRole("alertdialog")).toContainText(selected);
        await expect(page.getByRole("alertdialog")).not.toContainText(otherName);
        await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
        await expect(page.getByRole("article", { name: selected })).toHaveCount(0);
        await expect(page.getByRole("article", { name: otherName })).toBeVisible();
        expect((await inspect(page)) as unknown).toMatchObject({ deletedDecks: ["contract-deck"] });
      }
      expect((await inspect(page)) as unknown).toMatchObject({ studyRequests: [] });
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-04 deck-list 4 interaction normal
// @title View the chosen deck
// @case PLAYWRIGHT-DECK-LIST-19 deck-list 19 interaction normal
// @title Apply actions to the selected deck
test("PLAYWRIGHT-DECK-LIST-04 PLAYWRIGHT-DECK-LIST-19 Browse and edit the other deck", async ({ page }) => {
  await test.step("Given: a second deck with a different card and display format", async () => {
    await launch(page);
  });
  await test.step("When: View is selected on the second deck", async () => {
    await page.getByRole("button", { name: `Open actions for ${otherName}` }).click();
    await page.getByRole("menuitem", { name: "View", exact: true }).click();
  });
  await test.step("Then: only that deck's card is viewed", async () => {
    await expect(page.getByRole("button", { name: "Card front" })).toContainText("Other prompt");
    await expect(page.getByText("Hello", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("slider", { name: "Viewing progress" })).toHaveAttribute("aria-valuetext", "1 of 1");
  });
  await test.step("When: returning to edit the same second deck", async () => {
    await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
    await page.getByRole("button", { name: `Open actions for ${otherName}` }).click();
    await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  });
  await test.step("Then: its saved values are shown", async () => {
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(otherName);
    await expect(page.getByRole("combobox", { name: "Display format" })).toHaveValue("python");
  });
});

// @case PLAYWRIGHT-DECK-LIST-10 deck-list 10 interaction normal
test("PLAYWRIGHT-DECK-LIST-10 Add and deck menus are mutually exclusive", async ({ page }) => {
  await test.step("Given: two decks", async () => {
    await launch(page);
  });
  for (const name of [
    `Open actions for ${deckName}`,
    `Open actions for ${otherName}`,
    "Add",
    `Open actions for ${deckName}`,
  ]) {
    await test.step("When: another menu trigger is activated", async () => {
      await page.getByRole("button", { name, exact: true }).click();
    });
    await test.step("Then: exactly one menu remains and its trigger is expanded", async () => {
      await expect(page.getByRole("menu")).toHaveCount(1);
      await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-expanded", "true");
    });
  }
});

for (const active of [false, true]) {
  // @case PLAYWRIGHT-DECK-LIST-22 deck-list 22 render normal
  // @title Hide restart before a session starts
  // @case PLAYWRIGHT-DECK-LIST-23 deck-list 23 interaction normal
  // @title Navigate deck menus with arrow keys
  test(`PLAYWRIGHT-DECK-LIST-22 PLAYWRIGHT-DECK-LIST-23 Deck menu keyboard and restart: active=${active}`, async ({
    page,
  }) => {
    await test.step("Given: the selected deck has the stated study status", async () => {
      await launch(page, active ? "active" : "list");
    });
    const trigger = page.getByRole("button", { name: `Open actions for ${deckName}` });
    await test.step("When: the deck menu is opened", async () => {
      await trigger.click();
    });
    await test.step("Then: its initial focus and ordered actions match the study status", async () => {
      await expect(page.getByRole("menuitem")).toHaveText(
        active
          ? ["View", "Restart", "Download", "Edit", "Study history", "Delete"]
          : ["View", "Download", "Edit", "Study history", "Delete"]
      );
      await expect(page.getByRole("menuitem", { name: "View", exact: true })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("menuitem", { name: active ? "Restart" : "Download", exact: true })).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await expect(page.getByRole("menuitem", { name: "View", exact: true })).toBeFocused();
      await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
      if (!active) await expect(page.getByRole("button", { name: `Study ${deckName}`, exact: true })).toBeEnabled();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(trigger).toBeFocused();
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-25 deck-list 25 interaction normal
test("PLAYWRIGHT-DECK-LIST-25 Moving focus outside a menu preserves its destination", async ({ page }) => {
  await test.step("Given: an open deck menu", async () => {
    await launch(page);
    await page.getByRole("button", { name: `Open actions for ${deckName}` }).click();
    await expect(page.getByRole("menuitem", { name: "View", exact: true })).toBeFocused();
  });
  await test.step("When: focus moves to Add", async () => {
    await page.getByRole("button", { name: "Add", exact: true }).focus();
  });
  await test.step("Then: the menu closes without stealing focus", async () => {
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add", exact: true })).toBeFocused();
  });
});

for (const item of ["Download", "Edit", "Delete"] as const) {
  test(`PLAYWRIGHT-DECK-LIST-24 Actions survive transient blur: ${item}`, async ({ page }) => {
    await test.step("Given: the second deck's open menu", async () => {
      await launch(page);
      await page.getByRole("button", { name: `Open actions for ${otherName}` }).click();
      await expect(page.getByRole("menuitem", { name: "View", exact: true })).toBeFocused();
    });
    await test.step("When: focus briefly leaves the item then enters another item", async () => {
      await page.getByRole("menuitem", { name: item, exact: true }).evaluate((element) => {
        (document.activeElement as HTMLElement).blur();
        (element as HTMLElement).focus();
      });
      await page.keyboard.press("Enter");
    });
    await test.step("Then: the chosen operation executes for the selected deck", async () => {
      if (item === "Download")
        expect((await inspect(page)) as unknown).toMatchObject({
          downloads: [{ fileName: `${otherName}.csv`, content: expect.stringContaining("Other prompt") }],
        });
      else if (item === "Edit")
        await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(otherName);
      else await expect(page.getByRole("alertdialog")).toContainText(otherName);
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-07 deck-list 7 interaction normal
test("PLAYWRIGHT-DECK-LIST-07 Download uses the selected deck and closes its menu", async ({ page }) => {
  await test.step("Given: a populated deck list", async () => {
    await launch(page);
  });
  await test.step("When: Download is selected", async () => {
    await page.getByRole("button", { name: `Open actions for ${deckName}` }).click();
    await expect(page.getByRole("menu", { name: `Actions for ${deckName}` })).toBeVisible();
    await page.getByRole("menuitem", { name: "Download", exact: true }).click();
  });
  await test.step("Then: one download contains the target card and filename", async () => {
    expect((await inspect(page)) as unknown).toMatchObject({
      downloads: [
        { content: expect.stringContaining("Hello"), fileName: `${deckName}.csv`, mimeType: expect.any(String) },
      ],
    });
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-DECK-LIST-20 deck-list 20 render normal
test("PLAYWRIGHT-DECK-LIST-20 Local deck displays no remote synchronization marker", async ({ page }) => {
  const variant = await test.step("Given: a local deck", async () => "local");
  await test.step("When: the list is displayed", async () => {
    await launch(page, variant);
  });
  await test.step("Then: the deck's action remains available without remote indicators", async () => {
    const row = page.getByRole("article", { name: deckName });
    await expect(row.getByText("Remote deck", { exact: true })).toHaveCount(0);
    await expect(row.getByLabel("Remote deck")).toHaveCount(0);
    await expect(row.getByTitle("Remote deck")).toHaveCount(0);
    await expect(row.getByRole("button", { name: `Add cards to ${deckName}`, exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-DECK-LIST-21 deck-list 21 render normal
test("PLAYWRIGHT-DECK-LIST-21 PLAYWRIGHT-DECK-LIST-26 Pending deletion disables only its target and does not reopen its menu", async ({
  page,
}) => {
  await test.step("Given: deletion is held until a controlled failure", async () => {
    await launch(page, "pending-list-delete");
  });
  const trigger = page.getByRole("button", { name: `Open actions for ${deckName}` });
  await test.step("When: deletion is confirmed", async () => {
    await trigger.click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
  });
  await test.step("Then: only the target row is busy and every target control is disabled", async () => {
    for (const [name, pending] of [
      [deckName, true],
      [otherName, false],
    ] as const) {
      const row = page.getByRole("article", { name });
      await expect(row).toHaveAttribute("aria-busy", String(pending));
      for (const button of await row.getByRole("button").all()) {
        if (pending) await expect(button).toBeDisabled();
        else await expect(button).toBeEnabled();
      }
    }
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
  await test.step("When: the pending operation fails", async () => {
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: controls recover and the menu stays closed until opened again", async () => {
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(trigger).toBeEnabled();
    await expect(page.getByRole("button", { name: `Study ${deckName}`, exact: true })).toBeEnabled();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await trigger.click();
    await expect(page.getByRole("menu", { name: `Actions for ${deckName}` })).toBeVisible();
  });
});

// @case PLAYWRIGHT-APP-LAYOUT-01 deck-list 27 interaction normal
// @case PLAYWRIGHT-APP-LAYOUT-02 deck-list 28 render normal
test("PLAYWRIGHT-APP-LAYOUT-01 PLAYWRIGHT-APP-LAYOUT-02 Fixed header stays above scrollable deck content", async ({
  page,
}) => {
  await test.step("Given: a narrow viewport and forty decks", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
  });
  await test.step("When: initial content is displayed", async () => {
    await launch(page, "layout");
  });
  const header = page.locator("header");
  const first = page.getByRole("article", { name: "Deck 01", exact: true });
  const before = await header.boundingBox();
  await test.step("Then: the first card starts below the header", async () => {
    const box = await first.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(before!.y + before!.height);
  });
  await test.step("When: the content is scrolled down", async () => {
    await first.evaluate((element) => {
      const scrolling = element.closest(".overflow-y-auto") as HTMLElement;
      if (scrolling.scrollHeight <= scrolling.clientHeight) throw new Error("The page must scroll");
      scrolling.scrollTop = 100;
      scrolling.dispatchEvent(new Event("scroll"));
    });
  });
  await test.step("Then: the header is fixed and the first deck action remains below it", async () => {
    await expect.poll(() => first.evaluate((element) => element.closest(".overflow-y-auto")!.scrollTop)).toBe(100);
    const after = await header.boundingBox();
    expect(after!.y).toBe(before!.y);
    const button = await page.getByRole("button", { name: "Open cards in Deck 01", exact: true }).boundingBox();
    expect(button!.y).toBeGreaterThanOrEqual(after!.y + after!.height);
  });
});

for (const input of ["mouse", "keyboard"] as const) {
  // @case PLAYWRIGHT-DECK-LIST-105 deck-list 85 interaction normal
  // @title Edit a deck near the end of a long list on a short screen
  test(`PLAYWRIGHT-DECK-LIST-105 A deck near the end of a long list is edited from its menu at 568 by 320: ${input}`, async ({
    page,
  }) => {
    const name = "Deck 39";
    const openCards = page.getByRole("button", { name: `Open cards in ${name}`, exact: true });
    const trigger = page.getByRole("button", { name: `Open actions for ${name}`, exact: true });
    const edit = page.getByRole("menuitem", { name: "Edit", exact: true });
    // Names what the browser draws over the middle of the control, so a failure shows the element in the way.
    const coveredBy = (control: Locator) =>
      control.evaluate((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const drawn = document.elementFromPoint(left + width / 2, top + height / 2);
        if (drawn === null) return "outside the screen";
        return element.contains(drawn) ? "nothing" : (drawn.cloneNode(false) as Element).outerHTML;
      });
    await test.step("Given: forty decks on a 568 by 320 screen with the chosen deck below the visible part", async () => {
      await page.setViewportSize({ width: 568, height: 320 });
      await launch(page, "layout");
      await expect(trigger).not.toBeInViewport();
    });
    await test.step(`When: the deck's menu button is reached with the ${input}`, async () => {
      if (input === "mouse") await trigger.hover();
      else {
        await openCards.focus();
        await page.keyboard.press("Tab");
        await expect(trigger).toBeFocused();
      }
    });
    await test.step("Then: nothing covers the button", () =>
      expect.poll(() => coveredBy(trigger), `cover of "Open actions for ${name}"`).toBe("nothing"));
    await test.step("When: the menu is opened", () =>
      input === "mouse" ? trigger.click() : page.keyboard.press("Enter"));
    await test.step("Then: its sheet covers the list and the first action has focus", async () => {
      await expect(page.getByRole("menu", { name: `Actions for ${name}`, exact: true })).toBeVisible();
      await expect(page.getByRole("menuitem", { name: "View", exact: true })).toBeFocused();
      expect(await coveredBy(trigger)).not.toBe("nothing");
    });
    await test.step(`When: Edit is reached with the ${input}`, async () => {
      if (input === "mouse") await edit.hover();
      else {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        await expect(edit).toBeFocused();
      }
    });
    await test.step("Then: nothing covers Edit", () =>
      expect.poll(() => coveredBy(edit), 'cover of "Edit"').toBe("nothing"));
    await test.step("When: Edit is chosen", () => (input === "mouse" ? edit.click() : page.keyboard.press("Enter")));
    await test.step("Then: the chosen deck opens for editing", () =>
      expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(name));
  });
}

// @case PLAYWRIGHT-DECK-FORM-01 deck-create 1 interaction normal
// @case PLAYWRIGHT-DECK-FORM-02 deck-create 2 render normal
test("PLAYWRIGHT-DECK-FORM-01 PLAYWRIGHT-DECK-FORM-02 Create form accepts fields and omits unused settings", async ({
  page,
}) => {
  await test.step("Given: an empty deck creation form", async () => {
    await launch(page, "create");
  });
  await test.step("When: name and display format are entered", async () => {
    await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("New deck");
    await page.getByRole("combobox", { name: "Display format" }).selectOption("math");
  });
  await test.step("Then: entered values remain and unused settings are absent", async () => {
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("New deck");
    await expect(page.getByRole("combobox", { name: "Display format" })).toHaveValue("math");
    await expect(page.getByRole("checkbox", { name: "Convert line breaks", includeHidden: true })).toHaveCount(0);
    await expect(page.getByText("More settings", { exact: true })).toHaveCount(0);
    await expect(
      page.getByText("Combine two consecutive line breaks into one displayed line break.", { exact: true })
    ).toHaveCount(0);
  });
});

for (const [mode, saveId, failureId, requiredId, languageId] of [
  [
    "create",
    "PLAYWRIGHT-DECK-CREATE-01",
    "PLAYWRIGHT-DECK-CREATE-02",
    "PLAYWRIGHT-DECK-CREATE-03",
    "PLAYWRIGHT-DECK-CREATE-04",
  ],
  ["edit", "PLAYWRIGHT-DECK-EDIT-02", "PLAYWRIGHT-DECK-EDIT-03", "PLAYWRIGHT-DECK-EDIT-04", "PLAYWRIGHT-DECK-EDIT-05"],
] as const) {
  const submit = mode === "create" ? "Create deck" : "Save changes";
  // @case PLAYWRIGHT-DECK-CREATE-01 deck-create 3 interaction normal
  // @case PLAYWRIGHT-DECK-EDIT-02 deck-edit 5 interaction normal
  test(`${saveId} Save updates the real routed deck list`, async ({ page }) => {
    await test.step("Given: a valid deck form and successful external save", async () => {
      await launch(page, mode);
    });
    await test.step("When: valid values are saved", async () => {
      await page
        .getByRole("textbox", { name: "Deck name", exact: true })
        .fill(mode === "create" ? "New deck" : "Renamed deck");
      await page.getByRole("combobox", { name: "Display format" }).selectOption("math");
      await page.getByRole("button", { name: submit, exact: true }).click();
    });
    await test.step("Then: the saved deck is usable alongside the untouched other deck", async () => {
      if (mode === "create") {
        await expect(page.getByRole("heading", { level: 1, name: "New deck", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "tango", exact: true }).click();
      }
      await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
      await expect(
        page.getByRole("button", {
          name: mode === "create" ? "Add cards to New deck" : "Study Renamed deck",
          exact: true,
        })
      ).toBeVisible();
      await expect(page.getByRole("button", { name: `Study ${otherName}`, exact: true })).toBeVisible();
      if (mode === "edit")
        await expect(page.getByRole("button", { name: `Study ${deckName}`, exact: true })).toHaveCount(0);
    });
  });

  // @case PLAYWRIGHT-DECK-CREATE-02 deck-create 4 interaction error
  // @case PLAYWRIGHT-DECK-EDIT-03 deck-edit 6 interaction error
  test(`${failureId} Failed save retains values for retry`, async ({ page }) => {
    await test.step("Given: external saving will reject", async () => {
      await launch(page, `${mode}-failure`);
    });
    await test.step("When: a valid draft is submitted", async () => {
      await page
        .getByRole("textbox", { name: "Deck name", exact: true })
        .fill(mode === "create" ? "New deck" : "Renamed deck");
      await page.getByRole("combobox", { name: "Display format" }).selectOption("math");
      await page.getByRole("button", { name: submit, exact: true }).click();
    });
    await test.step("Then: a safe failure and editable values are retained", async () => {
      await expect(page.getByRole("alert")).toContainText(
        mode === "create" ? "Unable to create" : "Unable to save changes. Try again."
      );
      await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(
        mode === "create" ? "New deck" : "Renamed deck"
      );
      await expect(page.getByRole("combobox", { name: "Display format" })).toHaveValue("math");
      await expect(page.getByRole("button", { name: submit, exact: true })).toBeEnabled();
    });
  });

  for (const japanese of [false, true]) {
    for (const value of ["", "   "]) {
      // @case PLAYWRIGHT-DECK-CREATE-03 deck-create 5 interaction error
      // @case PLAYWRIGHT-DECK-EDIT-04 deck-edit 7 interaction error
      test(`${requiredId} Required name: language=${japanese ? "ja" : "en"}, input=${JSON.stringify(value)}`, async ({
        page,
      }) => {
        await test.step("Given: the localized form has an invalid name and valid display format", async () => {
          await launch(page, mode, { language: japanese ? "ja" : "en" });
          await page.getByRole("textbox", { name: japanese ? "デッキ名" : "Deck name", exact: true }).fill(value);
          await page.getByRole("combobox", { name: japanese ? "表示形式" : "Display format" }).selectOption("math");
        });
        await test.step("When: saving is requested", async () => {
          await page
            .getByRole("button", {
              name: japanese ? (mode === "create" ? "デッキを作成" : "変更を保存") : submit,
              exact: true,
            })
            .click();
        });
        await test.step("Then: the name error is announced on the field and saving has not started", async () => {
          const message = japanese ? "デッキ名は必須です。" : "Deck name is required.";
          const name = page.getByRole("textbox", { name: japanese ? "デッキ名" : "Deck name", exact: true });
          await expect(page.getByRole("alert")).toHaveText(message);
          await expect(name).toHaveAttribute("aria-invalid", "true");
          await expect(name).toHaveAccessibleDescription(message);
          await expect(name).toHaveValue(value);
          await expect(page.getByRole("combobox")).toHaveValue("math");
          expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
        });
      });
    }
  }

  // @case PLAYWRIGHT-DECK-CREATE-04 deck-create 6 interaction error
  // @case PLAYWRIGHT-DECK-EDIT-05 deck-edit 8 interaction error
  test(`${languageId} System language changes retain the draft, error relation and focus`, async ({ page }) => {
    await test.step("Given: the System language form has a visible required-name error", async () => {
      await launch(page, mode, { language: "system" });
      await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("   ");
      await page.getByRole("combobox").selectOption("math");
      await page.getByRole("button", { name: submit, exact: true }).click();
      await expect(page.getByText("Deck name is required.", { exact: true })).toBeVisible();
    });
    const name = page.locator("input[name='name']");
    const descriptionId = await name.getAttribute("aria-describedby");
    await name.focus();
    await name.evaluate((element) => element.setAttribute("data-original-input", "true"));
    for (const [language, label, message] of [
      ["ja-JP", "デッキ名", "デッキ名は必須です。"],
      ["en-US", "Deck name", "Deck name is required."],
    ] as const) {
      await test.step("When: the browser language changes without resubmitting", async () => {
        await callScenario(page, "decks", "setBrowserLanguage", language);
      });
      await test.step("Then: the same focused input retains its value and translated error", async () => {
        await expect(page.getByText(message, { exact: true })).toBeVisible();
        await expect(page.getByRole("textbox", { name: label, exact: true })).toHaveAttribute(
          "data-original-input",
          "true"
        );
        await expect(name).toHaveValue("   ");
        await expect(name).toBeFocused();
        await expect(name).toHaveAttribute("aria-describedby", descriptionId!);
        await expect(name).toHaveAccessibleDescription(message);
        await expect(page.getByRole("combobox")).toHaveValue("math");
        expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
      });
    }
  });
}

// @case PLAYWRIGHT-DECK-EDIT-01 deck-edit 4 render normal
test("PLAYWRIGHT-DECK-EDIT-01 Saved inputs belong only to the selected deck", async ({ page }) => {
  const variant = await test.step("Given: distinct saved deck values", async () => "edit");
  await test.step("When: the selected deck editor is displayed", async () => {
    await launch(page, variant);
  });
  await test.step("Then: its name and format are shown without the other name", async () => {
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(deckName);
    await expect(page.getByRole("combobox", { name: "Display format" })).toHaveValue("math");
    await expect(page.locator(`input[value="${otherName}"]`)).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-DECK-FORM-04 deck-edit 1 interaction normal
test("PLAYWRIGHT-DECK-FORM-04 Confirm deletion of 24 cards and retain the other deck", async ({ page }) => {
  await test.step("Given: the selected deck has twenty-four cards and the danger zone mentions its study records", async () => {
    await launch(page, "edit-delete");
    await expect(
      page.getByText(
        "Permanently delete this deck, its cards, and study session. Its study records will no longer appear in Study history.",
        { exact: true }
      )
    ).toBeVisible();
  });
  await test.step("When: deletion is requested", async () => {
    await page.getByRole("button", { name: "Delete deck", exact: true }).click();
  });
  await test.step("Then: the dialog identifies the target, the number of cards and the effect on Study history", async () => {
    await expect(
      page.getByRole("alertdialog", { name: "Delete deck?" }).getByText(deckName, { exact: true })
    ).toBeVisible();
    await expect(page.getByText("This permanently deletes 24 cards in this deck.", { exact: true })).toBeVisible();
    await expect(
      page.getByText("This deck's study records will no longer appear or count in Study history.", { exact: true })
    ).toBeVisible();
  });
  await test.step("When: deletion is confirmed", async () => {
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
  });
  await test.step("Then: the dialog closes and only the other deck remains", async () => {
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: `Study ${deckName}`, exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: `Study ${otherName}`, exact: true })).toBeVisible();
    expect((await inspect(page)) as unknown).toMatchObject({ deletedDecks: ["contract-deck"] });
  });
});

for (const escape of [false, true]) {
  // @case PLAYWRIGHT-DECK-FORM-05 deck-edit 2 interaction normal
  test(`PLAYWRIGHT-DECK-FORM-05 Cancel deletion with ${escape ? "Escape" : "Cancel"}`, async ({ page }) => {
    await test.step("Given: deletion confirmation is open", async () => {
      await launch(page, "edit");
      await page.getByRole("button", { name: "Delete deck", exact: true }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
    });
    await test.step("When: deletion is cancelled", async () => {
      if (escape) await page.keyboard.press("Escape");
      else await page.getByRole("alertdialog").getByRole("button", { name: "Cancel", exact: true }).click();
    });
    await test.step("Then: the unchanged editor remains without a deletion notification", async () => {
      await expect(page.getByRole("alertdialog")).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(deckName);
      await expect(page.getByText(/Deleted deck/)).toHaveCount(0);
      expect((await inspect(page)) as unknown).toMatchObject({ deletedDecks: [] });
    });
  });
}

// @case PLAYWRIGHT-DECK-FORM-06 deck-edit 3 interaction normal
test("PLAYWRIGHT-DECK-FORM-06 Pending deletion locks confirmation, cancellation and Escape", async ({ page }) => {
  await test.step("Given: deletion I/O is held pending", async () => {
    await launch(page, "pending-edit-delete");
  });
  await test.step("When: deletion is confirmed", async () => {
    await page.getByRole("button", { name: "Delete deck", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
  });
  await test.step("Then: both actions are locked and Escape cannot dismiss", async () => {
    await expect(
      page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true })
    ).toBeDisabled();
    await expect(page.getByRole("alertdialog").getByRole("button", { name: "Cancel", exact: true })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("alertdialog")).toBeVisible();
  });
  await test.step("When: I/O finishes", async () => {
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the editor finishes deletion normally", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
  });
});

for (const modifier of ["Control", "Meta"] as const) {
  // @case PLAYWRIGHT-DECK-CREATE-07 deck-create 9 interaction normal
  test(`PLAYWRIGHT-DECK-CREATE-07 ${modifier}+Enter creates the deck after IME composition ends`, async ({ page }) => {
    const name = page.getByRole("textbox", { name: "Deck name", exact: true });
    await test.step("Given: a named deck draft with focus in Deck name", async () => {
      await launch(page, "create");
      await name.fill("New deck");
      await expect(page.getByRole("button", { name: "Create deck", exact: true })).toHaveAttribute(
        "aria-keyshortcuts",
        "Control+Enter Meta+Enter"
      );
    });
    // Keydowns that confirm an IME conversion: during composition, and Safari's commit after compositionend.
    for (const { label, init } of [
      { label: "while IME composition is active", init: { isComposing: true } },
      { label: "as Safari's IME commit with keyCode 229", init: { isComposing: false, keyCode: 229 } },
    ]) {
      await test.step(`When: press ${modifier}+Enter ${label}`, async () => {
        await name.evaluate(
          (element, { key, keydown }) =>
            element.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: "Enter",
                ctrlKey: key === "Control",
                metaKey: key === "Meta",
                bubbles: true,
                cancelable: true,
                ...keydown,
              })
            ),
          { key: modifier, keydown: init }
        );
      });
      await test.step("Then: the draft stays unsaved", async () => {
        await expect(name).toHaveValue("New deck");
        await expect(page.getByRole("button", { name: "Create deck", exact: true })).toBeEnabled();
        expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [] });
      });
    }
    await test.step(`When: press ${modifier}+Enter after composition`, () => name.press(`${modifier}+Enter`));
    await test.step("Then: the deck is created once and opened", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "New deck", exact: true })).toBeVisible();
      const { deckWrites } = (await inspect(page)) as { deckWrites: { name: string; args: unknown[] }[] };
      expect(deckWrites).toMatchObject([{ name: "createDeck", args: [expect.anything(), { name: "New deck" }] }]);
      expect(deckWrites).toHaveLength(1);
    });
  });
}

// @case PLAYWRIGHT-DECK-CREATE-08 deck-create 10 render normal
for (const dark of [false, true])
  test(`PLAYWRIGHT-DECK-CREATE-08 the Deck name field border stands out dark=${dark}`, async ({ page }) => {
    const name = page.getByRole("textbox", { name: "Deck name", exact: true });
    await test.step("Given: an empty deck creation form in the chosen palette", async () => {
      await launch(page, "create", { dark: String(dark) });
      if (dark) await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
      await expect(name).toHaveValue("");
    });
    const { edge } = await test.step("When: the Deck name field border is measured", () => controlContrast(name));
    await test.step("Then: it reaches 3:1 against the form background", () => {
      expect(edge).toBeGreaterThanOrEqual(3);
    });
  });

for (const [language, label, upload, rendered, source] of [
  ["en", "Display format", "Upload a csv file", "Markdown and math (math)", "Markdown source (markdown)"],
  ["ja", "表示形式", "CSVファイルをアップロード", "Markdown・数式（math）", "Markdownの記法のまま（markdown）"],
] as const) {
  // @case PLAYWRIGHT-DECK-CREATE-52 deck-create 20 render normal
  // @title Display format tells rendered Markdown from its source
  test(`PLAYWRIGHT-DECK-CREATE-52 Display format tells rendered Markdown from its source: ${language}`, async ({
    page,
  }) => {
    const format = page.getByRole("combobox", { name: label });
    for (const screen of ["create", "edit", "import"]) {
      await test.step("Given: a new deck, a saved deck or a selected CSV file", async () => {
        await launch(page, screen, { language });
        if (screen === "import") await page.getByLabel(upload).setInputFiles(csvFile());
      });
      await test.step("When: the display formats are listed", async () => {
        await expect(format).toBeVisible();
      });
      await test.step("Then: one option says that it renders Markdown and math, and the markdown option says that it shows the source", async () => {
        await expect(format.getByRole("option", { name: rendered, exact: true })).toHaveAttribute("value", "math");
        await expect(format.getByRole("option", { name: source, exact: true })).toHaveAttribute("value", "markdown");
      });
    }
  });
}

// @case PLAYWRIGHT-DECK-EDIT-09 deck-edit 12 interaction error
test("PLAYWRIGHT-DECK-EDIT-09 Control+Enter from Display format shows the name error like Save changes", async ({
  page,
}) => {
  const name = page.getByRole("textbox", { name: "Deck name", exact: true });
  await test.step("Given: a blank name and focus in Display format", async () => {
    await launch(page, "edit");
    await name.fill("   ");
    await page.getByRole("combobox", { name: "Display format" }).focus();
  });
  await test.step("When: press Control+Enter", () => page.keyboard.press("Control+Enter"));
  await test.step("Then: Deck name is focused with its required error and nothing is saved", async () => {
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAccessibleDescription("Deck name is required.");
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [] });
  });
});

// @case PLAYWRIGHT-IMPORT-01 deck-import 1 render normal
// @case PLAYWRIGHT-IMPORT-06 deck-import 6 interaction normal
test("PLAYWRIGHT-IMPORT-01 PLAYWRIGHT-IMPORT-06 Initial import and on-demand CSV guidance", async ({ page }) => {
  const variant = await test.step("Given: no file is selected", async () => "import");
  const guidance = page.getByText(
    "Four columns without a header: front text, back text, tags (optional), and uniqueKey.",
    { exact: true }
  );
  await test.step("When: the initial import screen is displayed", async () => {
    await launch(page, variant);
  });
  await test.step("Then: upload is available without destination or preview", async () => {
    await expect(page.getByRole("heading", { name: "Add a deck", exact: true })).toBeVisible();
    await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Review import" })).toHaveCount(0);
    await expect(guidance).toBeHidden();
  });
  await test.step("When: CSV format is expanded", async () => {
    await page.getByText("CSV format", { exact: true }).click();
  });
  await test.step("Then: guidance appears without starting a preview", async () => {
    await expect(guidance).toBeVisible();
    await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
    await expect(page.getByRole("heading", { name: "Review import" })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-IMPORT-02 deck-import 2 interaction normal
test("PLAYWRIGHT-IMPORT-02 File selection parses the four-column CSV into a preview", async ({ page }) => {
  await test.step("Given: a CSV file and no preview or destination radio", async () => {
    await launch(page, "import");
    await expect(page.getByRole("heading", { name: "Review import" })).toHaveCount(0);
    await expect(page.getByRole("radio")).toHaveCount(0);
  });
  await test.step("When: the file is selected", async () => {
    await page
      .getByLabel("Upload a csv file")
      .setInputFiles(csvFile('"storybook prompt","storybook answer","story","storybook-import"'));
  });
  await test.step("Then: real parsing exposes the answer and valid row count", async () => {
    await expect(page.getByRole("heading", { name: "Review import", exact: true })).toBeVisible();
    await expect(page.getByText("1 valid", { exact: true })).toBeVisible();
    await expect(page.getByText("storybook answer", { exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-IMPORT-10 deck-import 10 interaction normal
// @title Separate preview from final confirmation
test("PLAYWRIGHT-IMPORT-10 Preview, choose again and confirmed import are separate operations", async ({ page }) => {
  await test.step("Given: a valid CSV after one blank line", async () => {
    await launch(page, "import");
  });
  await test.step("When: the CSV is selected", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile("\nfront,back,,key-1\n"));
  });
  await test.step("Then: both sides, key and skipped count appear before any save", async () => {
    const preview = page.getByRole("region", { name: "Review import" });
    for (const text of ["front", "back", "Unique key: key-1", "1 blank row skipped"])
      await expect(preview.getByText(text, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Add a deck", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Try this example" })).toHaveCount(0);
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
  await test.step("When: choosing a different source", async () => {
    await page.getByRole("button", { name: "Choose file or example" }).click();
  });
  await test.step("Then: preview clears without importing or announcing success", async () => {
    await expect(page.getByRole("heading", { name: "Review import" })).toHaveCount(0);
    await expect(page.getByRole("status", { name: "Toast notifications" })).toBeEmpty();
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
  await test.step("When: the CSV is reselected and explicitly added", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile());
    await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
  });
  await test.step("Then: the imported deck's card list and completion notification appear", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "deck", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "View front", exact: true })).toBeVisible();
    await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText("Imported 1 card");
  });
});

// @case PLAYWRIGHT-IMPORT-09 deck-import 9 interaction normal
test("PLAYWRIGHT-IMPORT-09 A replacement file does not mix with the old preview", async ({ page }) => {
  await test.step("Given: the first file's preview", async () => {
    await launch(page, "import");
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile());
    await expect(page.getByRole("region", { name: "Review import" })).toContainText("Unique key: key-1");
  });
  await test.step("When: choosing again selects a differently named CSV", async () => {
    await page.getByRole("button", { name: "Choose file or example", exact: true }).click();
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile("different,answer,,key-2", "different.csv"));
  });
  await test.step("Then: only replacement values are shown", async () => {
    const preview = page.getByRole("region", { name: "Review import" });
    await expect(preview).toContainText("Unique key: key-2");
    await expect(page.getByText("different.csv", { exact: true })).toBeVisible();
    await expect(preview.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("different");
    await expect(preview).not.toContainText("Unique key: key-1");
    await expect(preview.getByText("answer", { exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-IMPORT-11 deck-import 11 interaction error
test("PLAYWRIGHT-IMPORT-11 A missing key blocks the entire partly valid CSV", async ({ page }) => {
  await test.step("Given: one valid row, a blank row and an invalid third row", async () => {
    await launch(page, "import");
  });
  await test.step("When: the CSV is selected", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile("front,back,,key-1\n\ninvalid,answer,,"));
  });
  await test.step("Then: row-specific diagnostic and valid count are shown with Add disabled", async () => {
    await expect(page.getByRole("alert")).toContainText("Row 3: Unique key is required.");
    await expect(page.getByRole("alert")).toContainText("Choose a corrected CSV file to continue.");
    await expect(page.getByText("1 valid", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeDisabled();
  });
});

// @case PLAYWRIGHT-IMPORT-03 deck-import 3 interaction error
test("PLAYWRIGHT-IMPORT-03 Invalid CSV diagnostics are Japanese and cannot be confirmed", async ({ page }) => {
  await test.step("Given: Japanese import and a three-column CSV", async () => {
    await launch(page, "import", { language: "ja" });
  });
  await test.step("When: the invalid file is selected", async () => {
    await page.getByLabel("CSVファイルをアップロード").setInputFiles(csvFile("front,back,key"));
  });
  await test.step("Then: diagnostics, valid count and document language are Japanese", async () => {
    await expect(page.getByRole("alert")).toContainText("列数は4列である必要があります（現在は3列）。");
    await expect(page.getByText("有効: 0件", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "0枚のカードを追加", exact: true })).toBeDisabled();
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });
});

// @case PLAYWRIGHT-IMPORT-07 deck-import 7 render normal
test("PLAYWRIGHT-IMPORT-07 An import from an earlier visit keeps selection locked", async ({ page }) => {
  const variant = await test.step("Given: a previously accepted import is pending", async () =>
    "import-pending-selection");
  await test.step("When: the import page is displayed again", async () => {
    await launch(page, variant);
  });
  await test.step("Then: file and example selection stay disabled without a destination group", async () => {
    await expect(page.getByText("Importing…", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Upload a csv file")).toBeDisabled();
    await expect(page.getByRole("button", { name: "Try this example", exact: true })).toBeDisabled();
    await expect(page.getByRole("group", { name: "Save to" })).toHaveCount(0);
    await expect(page.getByRole("radio")).toHaveCount(0);
  });
});

for (const [name, key, fileName] of [
  ["Basic", "apple-001", "basic-sample.csv"],
  ["Math", "circle-area", "math-sample.csv"],
  ["Markdown", "markdown-source", "markdown-sample.csv"],
  ["Sample deck", "test/binarysearch/test_bisect_left.py", "deck-sample.csv"],
] as const) {
  // @case PLAYWRIGHT-IMPORT-08 deck-import 8 interaction normal
  // @title Try the selected example
  test(`PLAYWRIGHT-IMPORT-08 Example selection, keyboard download and real CSV parsing: ${name}`, async ({ page }) => {
    await test.step("Given: available import examples", async () => {
      await launch(page, "import");
    });
    await test.step("When: the example is selected and Download CSV is reached by Tab", async () => {
      await page.getByRole("button", { name, exact: true }).click();
      await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "Try this example", exact: true }).focus();
      await page.keyboard.press("Tab");
    });
    await test.step("Then: keyboard activation requests the selected example's CSV", async () => {
      await expect(page.getByRole("button", { name: "Download CSV", exact: true })).toBeFocused();
      await expect(page.getByRole("button", { name: "Download CSV", exact: true })).toBeEnabled();
      await page.keyboard.press("Enter");
      expect((await inspect(page)) as unknown).toMatchObject({
        downloads: [{ fileName, content: expect.stringContaining(key) }],
        deckWrites: [],
      });
    });
    await test.step("When: Try this example is selected", async () => {
      await page.getByRole("button", { name: "Try this example", exact: true }).click();
    });
    await test.step("Then: its parsed content and enabled Add are shown without saving", async () => {
      const preview = page.getByRole("region", { name: "Review import" });
      await expect(preview).toContainText(key);
      await expect(preview.getByRole("button", { name: /Add .* cards/ })).toBeEnabled();
      expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
    });
  });
}

for (const [kind, english, japanese] of [
  ["authentication", "A confirmed user is required", "アカウントへのインポートには認証済みユーザーが必要です。"],
  ["account-changed", "The account has changed", "アカウントが変わりました。CSVファイルや例をもう一度選んでください。"],
  ["permission", "You do not have permission", "このデータをインポートする権限がありません。"],
  ["network", "Unable to connect", "接続できませんでした。接続を確認して再試行してください。"],
  [
    "storage",
    "Free some storage space",
    "データを保存できませんでした。ストレージの空き容量を確保して再試行してください。",
  ],
  ["unknown", "The import preview could not be prepared", "インポートのプレビューを準備できませんでした。"],
] as const) {
  // @case PLAYWRIGHT-IMPORT-04 deck-import 4 interaction error
  // @title Show safe Japanese preview errors
  test(`PLAYWRIGHT-IMPORT-04 Safe file preparation failure is translated: ${kind}`, async ({ page }) => {
    await test.step("Given: the external file read fails with the specified cause", async () => {
      await launch(page, "import-read-failure", { failure: kind });
    });
    await test.step("When: the file is selected", async () => {
      await page.getByLabel("Upload a csv file").setInputFiles(csvFile());
    });
    await test.step("Then: safe English text is displayed", async () => {
      await expect(page.getByRole("alert")).toContainText(english);
    });
    await test.step("When: language changes to Japanese", async () => {
      await callScenario(page, "decks", "setLanguage", "ja");
    });
    await test.step("Then: cause-specific Japanese text hides internal diagnostics and allows selection", async () => {
      await expect(page.getByRole("alert")).toContainText(japanese);
      await expect(page.getByRole("alert")).not.toContainText("private diagnostic");
      await expect(page.getByLabel("CSVファイルをアップロード")).toBeEnabled();
    });
  });
}

// @case PLAYWRIGHT-IMPORT-12 deck-import 12 interaction error
test("PLAYWRIGHT-IMPORT-12 A file read failure recovers through a new selection", async ({ page }) => {
  await test.step("Given: the next file read will fail", async () => {
    await launch(page, "import-read-once");
  });
  await test.step("When: the unreadable file is selected", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile());
  });
  await test.step("Then: a safe error keeps all selection operations available", async () => {
    await expect(page.getByRole("alert")).toContainText("The import preview could not be prepared.");
    await expect(page.getByRole("alert")).not.toContainText("file read failed");
    await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
    await expect(page.getByRole("button", { name: "Try this example", exact: true })).toBeEnabled();
  });
  await test.step("When: a readable file is selected", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile());
  });
  await test.step("Then: the new content is previewed", async () => {
    await expect(page.getByRole("region", { name: "Review import" })).toContainText("Unique key: key-1");
  });
});

for (const [kind, text, english, japanese, userText] of [
  [
    "duplicate",
    "ユーザー入力,answer,,自作キー\nother,answer,,自作キー",
    'uniqueKey "自作キー" is duplicated',
    "一意キー「自作キー」がファイル内で重複しています。",
    "自作キー",
  ],
  [
    "columns",
    "ユーザー入力,answer",
    "Expected 4 columns",
    "列数は4列である必要があります（現在は2列）。",
    "ユーザー入力",
  ],
  ["empty", "", "The CSV file is empty", "CSVファイルが空です。", ""],
  [
    "quotes",
    '"ユーザー入力"bad,answer,,key',
    "Trailing quote on quoted field is malformed",
    "フィールドの閉じ引用符の形式が正しくありません。",
    "ユーザー入力",
  ],
  [
    "unknown",
    "",
    "The CSV could not be parsed.",
    "CSVを解析できませんでした。形式を確認してください。",
    "ユーザー入力",
  ],
] as const) {
  test(`PLAYWRIGHT-IMPORT-05 Parsed diagnostic translation preserves user content: ${kind}`, async ({ page }) => {
    await test.step("Given: an invalid file or an unknown parser diagnostic", async () => {
      await launch(page, kind === "unknown" ? "import-unknown-diagnostic" : "import");
    });
    await test.step("When: the file is parsed", async () => {
      if (kind !== "unknown") await page.getByLabel("Upload a csv file").setInputFiles(csvFile(text));
    });
    await test.step("Then: its safe English diagnostic is shown", async () => {
      await expect(page.getByRole("alert")).toContainText(english);
    });
    await test.step("When: language changes to Japanese", async () => {
      await callScenario(page, "decks", "setLanguage", "ja");
    });
    await test.step("Then: translated diagnostics retain original user strings", async () => {
      await expect(page.getByRole("alert")).toContainText(japanese);
      if (userText) await expect(page.getByRole("alert")).toContainText(userText);
      await expect(page.getByRole("alert")).not.toContainText("private diagnostic");
    });
  });
}

test("PLAYWRIGHT-IMPORT-10 Explicit confirmation holds selection until import completes", async ({ page }) => {
  await test.step("Given: creation I/O remains pending until released", async () => {
    await launch(page, "import-pending-confirmation");
  });
  await test.step("When: a CSV is selected", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile());
  });
  await test.step("Then: preview preparation alone does not save", async () => {
    await expect(page.getByRole("region", { name: "Review import" })).toBeVisible();
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
  await test.step("When: Add is explicitly selected", async () => {
    await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
  });
  await test.step("Then: import is pending and file selection is disabled", async () => {
    await expect(page.getByText("Importing…", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Choose file or example", exact: true })).toBeDisabled();
  });
  await test.step("When: creation I/O finishes", async () => {
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the real route opens the new deck's card list", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "deck", exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-DECK-IMPORT-18 deck-import 30 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-18 Review import suggests the file name and saves the edited name and format", async ({
  page,
}) => {
  const name = page.getByRole("textbox", { name: "Deck name", exact: true });
  const format = page.getByLabel("Display format");
  await test.step("Given: the import page and a valid order.csv", async () => {
    await launch(page, "import");
  });
  await test.step("When: order.csv is selected", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile("front,back,,key-1", "order.csv"));
  });
  await test.step("Then: the name drops the final .csv and the format starts at Default", async () => {
    await expect(name).toHaveValue("order");
    await expect(format).toHaveValue("");
    await expect(format.locator("option:checked")).toHaveText("Default");
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
  await test.step("When: the t and s shortcut letters are typed in the name and pressed in Display format", async () => {
    await name.fill("");
    await name.pressSequentially("Python tests");
    await format.press("t");
    await format.press("s");
  });
  await test.step("Then: typing stays on the import page", async () => {
    await expect(page).toHaveURL(/\/import$/);
    await expect(name).toHaveValue("Python tests");
  });
  await test.step("When: both letters are pressed outside the fields with Ctrl, Meta and Alt", async () => {
    await page.getByRole("button", { name: "Add 1 card", exact: true }).focus();
    for (const modifier of ["Control", "Meta", "Alt"]) {
      await page.keyboard.press(`${modifier}+t`);
      await page.keyboard.press(`${modifier}+s`);
    }
  });
  await test.step("Then: the import page and its input remain", async () => {
    await expect(page).toHaveURL(/\/import$/);
    await expect(name).toHaveValue("Python tests");
  });
  await test.step("When: a code format is chosen and the cards are added", async () => {
    await format.selectOption("python");
    await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
  });
  await test.step("Then: the saved Deck uses the entered name and format", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Python tests", exact: true })).toBeVisible();
    const result = (await inspect(page)) as {
      deckWrites: { args: [string, { id: string; name: string; category: string }] }[];
      decks: { id: string; name: string; category: string }[];
    };
    expect(result.deckWrites).toHaveLength(1);
    expect(result.deckWrites[0]!.args[1]).toMatchObject({ name: "Python tests", category: "python" });
    expect(result.decks).toContainEqual(
      expect.objectContaining({ id: result.deckWrites[0]!.args[1].id, name: "Python tests", category: "python" })
    );
  });
});

for (const [language, upload, label, add, message] of [
  ["en", "Upload a csv file", "Deck name", "Add 1 card", "Deck name is required."],
  ["ja", "CSVファイルをアップロード", "デッキ名", "1枚のカードを追加", "デッキ名は必須です。"],
] as const) {
  // @case PLAYWRIGHT-DECK-IMPORT-19 deck-import 31 interaction error
  // @title Reject whitespace-only deck names consistently
  test(`PLAYWRIGHT-DECK-IMPORT-19 A blank name is rejected with the Deck form message: ${language}`, async ({
    page,
  }) => {
    const name = page.getByRole("textbox", { name: label, exact: true });
    await test.step("Given: a valid CSV preview whose name is only spaces", async () => {
      await launch(page, "import", { language });
      await page.getByLabel(upload).setInputFiles(csvFile("front,back,,key-1", "order.csv"));
      await expect(name).toHaveValue("order");
      await name.fill("   ");
    });
    await test.step("When: the cards are added", async () => {
      await page.getByRole("button", { name: add, exact: true }).click();
    });
    await test.step("Then: the announced Deck form message explains the field and nothing is saved", async () => {
      await expect(page.getByRole("alert")).toHaveText(message);
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await expect(name).toHaveAccessibleDescription(message);
      await expect(name).toBeFocused();
      await expect(page).toHaveURL(/\/import$/);
      expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
    });
  });
}

// @case PLAYWRIGHT-DECK-IMPORT-20 deck-import 32 interaction error
test("PLAYWRIGHT-DECK-IMPORT-20 A retry after a failed save keeps the entered name and format", async ({ page }) => {
  const name = page.getByRole("textbox", { name: "Deck name", exact: true });
  const format = page.getByLabel("Display format");
  await test.step("Given: the first Deck save fails and the preview has an edited name and format", async () => {
    await launch(page, "import-save-failure-once");
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile("front,back,,key-1", "order.csv"));
    await name.fill("Orders 2026");
    await format.selectOption("math");
  });
  await test.step("When: the cards are added and the save fails", async () => {
    await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
  });
  await test.step("Then: the failure is shown and the entered values stay", async () => {
    await expect(page.getByRole("alert")).toContainText("Import failed.");
    await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
    await expect(name).toHaveValue("Orders 2026");
    await expect(format).toHaveValue("math");
    await expect(page).toHaveURL(/\/import$/);
  });
  await test.step("When: the page is left and opened again", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Import decks", exact: true }).click();
  });
  await test.step("Then: the submitted name and format are shown again", async () => {
    await expect(name).toHaveValue("Orders 2026");
    await expect(format).toHaveValue("math");
    await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
  });
  await test.step("When: the import is retried without changes", async () => {
    await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
  });
  await test.step("Then: the retry saves the entered values to the same single Deck", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Orders 2026", exact: true })).toBeVisible();
    const result = (await inspect(page)) as {
      deckWrites: { args: [string, { id: string; name: string; category: string }] }[];
      decks: { id: string; name: string; category: string }[];
    };
    const [failed, retried] = result.deckWrites.map((write) => write.args[1]);
    expect(result.deckWrites).toHaveLength(2);
    expect(retried).toEqual(failed);
    expect(retried).toMatchObject({ name: "Orders 2026", category: "math" });
    expect(result.decks.filter((deck) => deck.name === "Orders 2026")).toEqual([
      expect.objectContaining({ id: retried!.id, category: "math" }),
    ]);
  });
});

// @case PLAYWRIGHT-DECK-IMPORT-28 deck-import 40 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-28 Leaving before importing keeps the edited name and format", async ({ page }) => {
  const name = page.getByRole("textbox", { name: "Deck name", exact: true });
  const format = page.getByLabel("Display format");
  await test.step("Given: the previewed Basic example has an edited name and format", async () => {
    await launch(page, "import");
    await page.getByRole("button", { name: "Try this example", exact: true }).click();
    await expect(name).toHaveValue("basic-sample.csv");
    await name.fill("Fruits lesson");
    await format.selectOption("math");
  });
  await test.step("When: another page is opened from the header and import is opened again", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Import decks", exact: true }).click();
  });
  await test.step("Then: the preview keeps the edited name and format without saving", async () => {
    await expect(page.getByRole("button", { name: "Add 3 cards", exact: true })).toBeEnabled();
    await expect(name).toHaveValue("Fruits lesson");
    await expect(format).toHaveValue("math");
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
  await test.step("When: a CSV is chosen instead of the example", async () => {
    await page.getByRole("button", { name: "Choose file or example", exact: true }).click();
    await page.getByLabel("Upload a csv file").setInputFiles(csvFile("front,back,,key-1", "order.csv"));
  });
  await test.step("Then: the form starts from the new file's name and the Default format", async () => {
    await expect(name).toHaveValue("order");
    await expect(format).toHaveValue("");
  });
});

// @case PLAYWRIGHT-DECK-IMPORT-22 deck-import 34 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-22 The card preview follows the chosen display format", async ({ page }) => {
  const preview = page.getByRole("region", { name: "Review import" });
  const format = page.getByLabel("Display format");
  const code = preview.locator("code[data-language]");
  await test.step("Given: a Python back side previewed with the Default format", async () => {
    await launch(page, "import");
    await page
      .getByLabel("Upload a csv file")
      .setInputFiles(csvFile('front,"def draft():\n    return 42",,key-1', "order.csv"));
    await expect(preview.getByText("Unique key: key-1", { exact: true })).toBeVisible();
    await expect(format).toHaveValue("");
    await expect(code).toHaveCount(0);
  });
  await test.step("When: python is chosen as the display format", async () => {
    await format.selectOption("python");
  });
  await test.step("Then: the back side is highlighted as Python and nothing is saved", async () => {
    await expect(code).toHaveAttribute("data-language", "python");
    await expect(preview.locator(".hljs-title")).toHaveText("draft");
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
});

for (const [name, text, counts] of [
  ["LF after the last record", "front,back,,key-1\n", ["1 valid"]],
  ["CRLF after the last record", "front,back,,key-1\r\n", ["1 valid"]],
  ["a blank line between records", "front,back,,key-1\n\nnext,answer,,key-2\n", ["2 valid", "1 blank row skipped"]],
] as const) {
  // @case PLAYWRIGHT-DECK-IMPORT-23 deck-import 35 interaction normal
  // @title Ignore terminal newlines and omit zero counts
  test(`PLAYWRIGHT-DECK-IMPORT-23 Only real blank rows and nonzero counts are reported: ${name}`, async ({ page }) => {
    const validation = page.getByRole("list", { name: "Validation", exact: true });
    await test.step("Given: the import screen and a valid CSV", async () => {
      await launch(page, "import");
    });
    await test.step("When: the CSV is selected", async () => {
      await page.getByLabel("Upload a csv file").setInputFiles(csvFile(text));
    });
    await test.step("Then: the counts list only the rows the file really has", async () => {
      await expect(validation.getByRole("listitem")).toHaveText([...counts]);
    });
  });
}

// @case PLAYWRIGHT-DECK-IMPORT-35 deck-import 50 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-35 A large file's card counts group their digits", async ({ page }) => {
  await test.step("Given: the import screen", () => launch(page, "import"));
  await test.step("When: a CSV with 1,500 cards is selected", () =>
    page
      .getByLabel("Upload a csv file")
      .setInputFiles(csvFile(Array.from({ length: 1500 }, (_, index) => `front,back,,key-${index}\n`).join(""))));
  await test.step("Then: every count in the preview and on the Add button reads 1,500", async () => {
    const preview = page.getByRole("region", { name: "Review import" });
    for (const text of ["1,500 cards are ready to add", "1,500 valid", /^Showing \d+ of 1,500 cards$/])
      await expect(preview.getByText(text, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add 1,500 cards", exact: true })).toBeEnabled();
  });
});

for (const [language, upload, chooseAgain] of [
  ["en", "Upload a csv file", "Choose file or example"],
  ["ja", "CSVファイルをアップロード", "ファイル・例を選び直す"],
] as const) {
  for (const { width, height } of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    // @case PLAYWRIGHT-DECK-IMPORT-24 deck-import 37 render normal
    // @title Make the selected filename readable and offer one replacement action
    test(`PLAYWRIGHT-DECK-IMPORT-24 The chosen file name stays readable with one way to choose again: ${language}, ${width}x${height}`, async ({
      page,
    }) => {
      const fileName = page.getByText("my-vocabulary-list.csv", { exact: true });
      const action = page.getByRole("button", { name: chooseAgain, exact: true });
      await test.step("Given: a previewed CSV at the screen size", async () => {
        await page.setViewportSize({ width, height });
        await launch(page, "import", { language });
        await page.getByLabel(upload).setInputFiles(csvFile("front,back,,key-1\n", "my-vocabulary-list.csv"));
      });
      const { name, button, lineHeight } = await test.step("When: the chosen file is reviewed", async () => {
        await expect(fileName).toBeVisible();
        return {
          name: await fileName.boundingBox(),
          button: await action.boundingBox(),
          lineHeight: await fileName.evaluate((element) => parseFloat(getComputedStyle(element).lineHeight)),
        };
      });
      await test.step("Then: the name fits one line and choosing again is the only file action", async () => {
        expect(name?.height).toBeLessThan(lineHeight * 1.5);
        if (width < 768) expect(button?.y).toBeGreaterThanOrEqual((name?.y ?? 0) + (name?.height ?? 0));
        else expect(button?.y).toBeLessThan((name?.y ?? 0) + (name?.height ?? 0));
        await expect(action).toBeEnabled();
        await expect(page.getByLabel(upload)).toHaveCount(0);
      });
    });
  }
}

// @case PLAYWRIGHT-DECK-IMPORT-25 deck-import 36 render normal
// @title Distinguish the file input border from the background
for (const dark of [false, true])
  test(`PLAYWRIGHT-DECK-IMPORT-25 the file drop zone border stands out dark=${dark}`, async ({ page }) => {
    const upload = page.getByLabel("Upload a csv file");
    await test.step("Given: the import screen in the chosen palette before a file is chosen", async () => {
      await launch(page, "import", { dark: String(dark) });
      if (dark) await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
      await expect(upload).toBeEnabled();
    });
    const { edge } = await test.step("When: the drop zone border is measured", () =>
      controlContrast(upload.locator("xpath=ancestor::label")));
    await test.step("Then: it reaches 3:1 against the import background", () => {
      expect(edge).toBeGreaterThanOrEqual(3);
    });
  });

// @case PLAYWRIGHT-DECK-IMPORT-26 deck-import 38 render normal
// @title Confirm import from anywhere in a long preview
for (const { width, height, pinned } of [
  { width: 320, height: 568, pinned: true },
  { width: 375, height: 812, pinned: true },
  { width: 1280, height: 800, pinned: true },
  { width: 812, height: 375, pinned: false },
])
  test(`PLAYWRIGHT-DECK-IMPORT-26 A long preview can be confirmed from anywhere: ${width}x${height}`, async ({
    page,
  }) => {
    const confirm = page.getByRole("button", { name: "Add 12 cards", exact: true });
    const middleBack = page.getByText("back 5", { exact: true });
    const expectConfirmation = async () => {
      if (!pinned) return expect(confirm).not.toBeInViewport();
      await expect(confirm).toBeInViewport({ ratio: 1 });
      const box = (await confirm.boundingBox())!;
      expect(height - (box.y + box.height)).toBeLessThan(16);
    };
    await test.step("Given: the import screen at the screen size", async () => {
      await page.setViewportSize({ width, height });
      await launch(page, "import");
    });
    await test.step("When: a CSV with 12 valid rows is previewed", async () => {
      const rows = Array.from({ length: 12 }, (_, index) => `front ${index + 1},back ${index + 1},,key-${index + 1}`);
      await page.getByLabel("Upload a csv file").setInputFiles(csvFile(`${rows.join("\n")}\n`));
      await expect(confirm).toBeEnabled();
    });
    await test.step("Then: a tall enough screen already shows the confirmation at its bottom", expectConfirmation);
    await test.step("When: the fifth card is scrolled into view", async () => {
      await middleBack.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await expect(middleBack).toBeInViewport({ ratio: 1 });
    });
    await test.step("Then: the confirmation stays in place without covering the card", async () => {
      await expectConfirmation();
      if (!pinned) return;
      const card = (await middleBack.boundingBox())!;
      const button = (await confirm.boundingBox())!;
      expect(card.y + card.height).toBeLessThanOrEqual(button.y);
    });
  });

// @case PLAYWRIGHT-DECK-IMPORT-14 deck-import 26 interaction error
// @title Keep CSV diagnostics and input across system language changes
test("PLAYWRIGHT-DECK-IMPORT-14 Cached CSV diagnostics follow System language without rereading", async ({ page }) => {
  let context: string[];
  await test.step("Given: a CSV preview with cached English diagnostics and user context", async () => {
    await launch(page, "import", { language: "system" });
    await page
      .getByLabel("Upload a csv file")
      .setInputFiles(csvFile('問題,回答,個人タグ,key-1\n,,,key-2\n"unterminated', "日本語.csv"));
    await expect(page.getByRole("alert")).toContainText("Front text is required.");
    context = await page.getByRole("alert").locator("code").allTextContents();
  });
  await test.step("When: the browser language changes and accidental file rereads are rejected", async () => {
    await page.evaluate(() => {
      File.prototype.text = () => Promise.reject(new Error("Unexpected file reread"));
      File.prototype.arrayBuffer = () => Promise.reject(new Error("Unexpected file reread"));
    });
    await callScenario(page, "decks", "setBrowserLanguage", "ja-JP");
  });
  await test.step("Then: diagnostics translate with the same preview, order and original user input", async () => {
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    const alert = page.getByRole("alert");
    await expect(alert).toContainText("表面のテキストは必須です。");
    await expect(alert).toContainText("裏面のテキストは必須です。");
    await expect(alert).toContainText("引用符で囲まれたフィールドが閉じられていません。");
    await expect(alert.getByRole("listitem")).toHaveCount(3);
    await expect(alert.locator("code")).toHaveText(context);
    await expect(page.getByText("有効: 1件", { exact: true })).toBeVisible();
    await expect(page.getByText("無効: 2件", { exact: true })).toBeVisible();
    await expect(page.getByText("問題", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "1枚のカードを追加", exact: true })).toBeDisabled();
    await expect(page).toHaveURL(/\/import$/);
  });
});

// @case PLAYWRIGHT-DECK-LIST-27 deck-list 29 interaction normal
test("PLAYWRIGHT-DECK-LIST-27 Reserved identifiers remain distinct across navigation and reload", async ({ page }) => {
  await test.step("Given: plain and reserved-character deck identifiers", async () => {
    await launch(page, "reserved-identifiers");
  });
  const before = await inspect(page);
  for (const [id, name, prompt, other] of [
    ["deck-special", "Plain identifier", "Plain prompt", "Reserved prompt"],
    ["deck-special?#suffix", "Reserved identifier", "Reserved prompt", "Plain prompt"],
  ] as const) {
    await test.step("When: the selected deck's name is activated", async () => {
      if (new URL(page.url()).pathname !== "/") await page.getByRole("button", { name: "tango", exact: true }).click();
      await page.getByRole("button", { name: `Open cards in ${name}`, exact: true }).click();
    });
    await test.step("Then: the identifier is encoded without query or fragment", async () => {
      const url = new URL(page.url());
      expect(url.pathname).toBe(`/deck/${encodeURIComponent(id)}`);
      expect(url.search).toBe("");
      expect(url.hash).toBe("");
    });
    for (const entry of ["navigation", "direct", "reload"]) {
      await test.step("When: entering the same route through the selected entry method", async () => {
        if (entry === "direct") await page.goto(`/deck/${encodeURIComponent(id)}`);
        if (entry === "reload") await page.reload();
      });
      await test.step("Then: only the selected deck's cards are displayed without writes", async () => {
        await expect(page.getByRole("button", { name: `View ${prompt}`, exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: `View ${other}`, exact: true })).toHaveCount(0);
        await expect(page.getByText("Hello", { exact: true })).toHaveCount(0);
        expect(await inspect(page)).toEqual(before);
      });
    }
  }
});

test("PLAYWRIGHT-DECK-LIST-29 Review deadlines update counts without writes", async ({ page }) => {
  await test.step("Given: one due card, one new card and a deadline one second away", async () => {
    await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
    await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
    await launch(page, "deadline");
  });
  const before = await inspect(page);
  await test.step("When: focus refreshes counts before the deadline", async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  });
  await test.step("Then: the future card is not due", async () => {
    await expect(page.getByText("1 due · 1 new", { exact: true })).toHaveCount(2);
  });
  await test.step("When: the deadline arrives", async () => {
    await page.clock.runFor(1000);
  });
  await test.step("Then: counts update with no card or session changes", async () => {
    await expect(page.getByText("2 due · 1 new", { exact: true })).toHaveCount(2);
    expect(await inspect(page)).toEqual(before);
  });
});

// @case PLAYWRIGHT-DECK-LIST-38 deck-list 40 interaction normal
test("PLAYWRIGHT-DECK-LIST-38 Continue accepts only the first activation: rejection=false", async ({ page }) => {
  await test.step("Given: two resumable decks and a delayed external touch operation", async () => {
    await launch(page, "continue-success", { account: "linked" });
  });
  const first = page.getByRole("button", { name: `Continue ${deckName}`, exact: true });
  const other = page.getByRole("button", { name: `Continue ${otherName}`, exact: true });
  await test.step("When: Continue is activated and both buttons receive repeated activation", async () => {
    await first.press("Enter");
    await expect(first).toBeDisabled();
    await first.dispatchEvent("click");
    await other.dispatchEvent("click");
  });
  await test.step("Then: only the selected deck has pending feedback and all Continue buttons are locked", () =>
    expectContinuePending(page));
  await test.step("When: the original operation settles", async () => {
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: only the accepted deck resumes at its saved card", async () => {
    await expect(page).toHaveURL(/\/deck\/contract-deck\/study$/);
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("0");
    expect((await inspect(page)) as unknown).toMatchObject({
      touchedDecks: ["contract-deck", "contract-deck"],
      studyRequests: [],
      deckWrites: [],
    });
  });
});

// @case PLAYWRIGHT-DECK-LIST-39 deck-list 41 interaction error
test("PLAYWRIGHT-DECK-LIST-39 Continue accepts only the first activation: rejection=true", async ({ page }) => {
  await test.step("Given: two resumable decks and a delayed external touch operation", async () => {
    await launch(page, "continue-failure", { account: "linked" });
  });
  const first = page.getByRole("button", { name: `Continue ${deckName}`, exact: true });
  const other = page.getByRole("button", { name: `Continue ${otherName}`, exact: true });
  await test.step("When: Continue is activated and both buttons receive repeated activation", async () => {
    await first.click();
    await expect(first).toBeDisabled();
    await first.dispatchEvent("click");
    await other.dispatchEvent("click");
  });
  await test.step("Then: only the selected deck has pending feedback and all Continue buttons are locked", () =>
    expectContinuePending(page));
  await test.step("When: the original operation settles", async () => {
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the failure is announced and only the accepted deck resumes at its saved card", async () => {
    await expect(page).toHaveURL(/\/deck\/contract-deck\/study$/);
    await expect(page.getByRole("alert")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("0");
  });
  await test.step("When: the user goes back to the deck list", async () => {
    await page.goBack();
  });
  await test.step("Then: every deck can be continued and no other request was made", async () => {
    await expect(page).toHaveURL(/\/$/);
    await expect(first).toBeEnabled();
    await expect(other).toBeEnabled();
    await expect(page.getByText("Resuming study…", { exact: true })).toHaveCount(0);
    expect((await inspect(page)) as unknown).toMatchObject({
      touchedDecks: ["contract-deck", "contract-deck"],
      studyRequests: [],
    });
  });
  await test.step("When: the other deck is continued", async () => {
    await other.click();
  });
  await test.step("Then: only the accepted deck resumes at its saved card", async () => {
    await expect(page).toHaveURL(/\/deck\/other-deck\/study$/);
    await expect(page.getByRole("button", { name: "Other second prompt", exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("1");
    expect((await inspect(page)) as unknown).toMatchObject({
      touchedDecks: ["contract-deck", "contract-deck", "other-deck", "other-deck"],
      studyRequests: [],
      deckWrites: [],
    });
  });
});

for (const height of [360, 640]) {
  // @case PLAYWRIGHT-DECK-LIST-40 deck-list 42 interaction normal
  // @title Read and cancel deletion of a long deck name
  test(`PLAYWRIGHT-DECK-LIST-40 Long deletion content and cancellation remain reachable at height ${height}`, async ({
    page,
  }) => {
    const name = `START ${"Long deletion target name ".repeat(12)}END`;
    await test.step("Given: a long-name deck with a saved active session", async () => {
      await page.setViewportSize({ width: 360, height });
      await launch(page, "long-delete");
      await page.getByRole("button", { name: `Open actions for ${name}`, exact: true }).click();
      await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
      await expect(page.getByRole("alertdialog").getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
    });
    const before = await inspect(page);
    const dialog = page.getByRole("alertdialog", { name: "Delete deck?" });
    const target = dialog.getByText(name, { exact: true });
    const cancel = dialog.getByRole("button", { name: "Cancel", exact: true });
    const confirm = dialog.getByRole("button", { name: "Delete deck", exact: true });
    const fullyVisible = (locator: ReturnType<Page["getByRole"]>) =>
      locator.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
      });
    await test.step("When: the dialog's heading and independently scrolling name are read", async () => {
      await page.mouse.move(8, height / 2);
      await page.mouse.wheel(0, -10000);
      const heading = dialog.getByRole("heading", { name: "Delete deck?", exact: true });
      await heading.click({ trial: true });
      expect(await fullyVisible(heading)).toBe(true);
      await target.focus();
      await target.press("Home");
      await expect.poll(() => target.evaluate((element) => element.scrollTop)).toBe(0);
      expect(await fullyVisible(target)).toBe(true);
      await target.press("End");
    });
    await test.step("Then: the name's end and each warning remain reachable", async () => {
      await expect
        .poll(() => target.evaluate((element) => element.scrollTop + element.clientHeight >= element.scrollHeight - 1))
        .toBe(true);
      expect(await target.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
      for (const text of [
        "This permanently deletes 5 cards in this deck.",
        "Any in-progress study session for this deck will also end.",
        "This deck's study records will no longer appear or count in Study history.",
        "This action cannot be undone.",
      ]) {
        const paragraph = dialog.getByText(text, { exact: true });
        await paragraph.scrollIntoViewIfNeeded();
        await paragraph.click({ trial: true });
        expect(await fullyVisible(paragraph)).toBe(true);
      }
    });
    await test.step("When: keyboard navigation reaches both actions and returns to Cancel", async () => {
      await target.focus();
      await page.keyboard.press("Tab");
      await expect(cancel).toBeFocused();
      expect(await fullyVisible(cancel)).toBe(true);
      await page.keyboard.press("Shift+Tab");
      await expect(target).toBeFocused();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(confirm).toBeFocused();
      expect(await fullyVisible(confirm)).toBe(true);
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Enter");
    });
    await test.step("Then: cancellation restores the trigger without changing any prepared data", async () => {
      await expect(dialog).toHaveCount(0);
      await expect(page.getByRole("button", { name: `Open actions for ${name}`, exact: true })).toBeFocused();
      expect(await inspect(page)).toEqual(before);
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-43 deck-list 45 interaction error
test("PLAYWRIGHT-DECK-LIST-43 Deletion success remains successful when session cleanup fails", async ({ page }) => {
  await test.step("Given: a deck whose external session cleanup rejects", async () => {
    await launch(page, "cleanup-failure");
  });
  await test.step("When: deck deletion is confirmed", async () => {
    await page.getByRole("button", { name: `Open actions for ${deckName}`, exact: true }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
  });
  await test.step("Then: the target disappears with only the cleanup-specific warning", async () => {
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("alert")).toContainText(
      "The deck was deleted, but its study session could not be closed."
    );
    await expect(
      page.getByText("Unable to delete this deck. Check your connection and try again.", { exact: true })
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: `Open cards in ${deckName}`, exact: true })).toHaveCount(0);
    await expect(page.getByRole("article", { name: otherName, exact: true })).toBeVisible();
  });
});

// @case PLAYWRIGHT-DECK-EDIT-07 deck-edit 10 interaction normal
test("PLAYWRIGHT-DECK-EDIT-07 Keep editing preserves a draft and a later discard returns to saved values", async ({
  page,
}) => {
  await test.step("Given: an unsaved deck name", async () => {
    await launch(page, "edit");
    await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Unsaved deck");
  });
  await test.step("When: leaving is requested and cancelled", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page
      .getByRole("alertdialog", { name: "Discard unsaved changes?" })
      .getByRole("button", { name: "Keep editing", exact: true })
      .click();
  });
  await test.step("Then: the draft stays in the same editor", async () => {
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Unsaved deck");
  });
  await test.step("When: a second leave attempt discards the changes", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page
      .getByRole("alertdialog", { name: "Discard unsaved changes?" })
      .getByRole("button", { name: "Discard changes", exact: true })
      .click();
  });
  await test.step("Then: the saved name appears without any save request", async () => {
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("button", { name: `Open cards in ${deckName}`, exact: true })).toBeVisible();
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
});

// @case PLAYWRIGHT-DECK-EDIT-52 deck-edit 55 interaction error
test("PLAYWRIGHT-DECK-EDIT-52 Deleting a deck that left the loaded data explains why and keeps the draft", async ({
  page,
}) => {
  const name = page.getByRole("textbox", { name: "Deck name", exact: true });
  const remove = page.getByRole("button", { name: "Delete deck", exact: true });
  await test.step("Given: an unsaved name and an open deletion confirmation for a deck that leaves the loaded data", async () => {
    await launch(page, "edit");
    await name.fill("Unsaved deck");
    await remove.click();
    await expect(page.getByRole("alertdialog", { name: "Delete deck?" })).toBeVisible();
    await callScenario(page, "decks", "removeOpenedDeck");
  });
  await test.step("When: deletion is confirmed", async () => {
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
  });
  await test.step("Then: the confirmation closes and a failure is reported", async () => {
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("alert")).toContainText("Unable to delete this deck.");
  });
  await test.step("When: deletion is requested again", async () => {
    await remove.click();
  });
  await test.step("Then: a message says that the deck is no longer available, and the draft stays without a deletion", async () => {
    await expect(page.getByRole("alert")).toContainText(
      "This deck is no longer available on this device, so it cannot be deleted."
    );
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(name).toHaveValue("Unsaved deck");
    expect((await inspect(page)) as unknown).toMatchObject({ deletedDecks: [], deckWrites: [], cardWrites: [] });
  });
  await test.step("When: the editor is left and the draft is discarded", async () => {
    await page.getByRole("button", { name: "Back to decks", exact: true }).click();
    await page
      .getByRole("alertdialog", { name: "Discard unsaved changes?" })
      .getByRole("button", { name: "Discard changes", exact: true })
      .click();
  });
  await test.step("Then: the deck list shows only the other deck", async () => {
    await expect(page.getByRole("button", { name: `Open cards in ${otherName}`, exact: true })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(1);
  });
});

const fullStorageSaves: {
  operation: string;
  screen: [domain: string, variant: string, params?: Record<string, string>];
  save: (page: Page) => Promise<void>;
  message?: string;
}[] = [
  {
    operation: "deleting a deck",
    screen: ["decks", "list"],
    save: async (page) => {
      await page.getByRole("button", { name: `Open actions for ${deckName}`, exact: true }).click();
      await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
    },
  },
  {
    operation: "continuing a study session",
    screen: ["decks", "continue-success"],
    save: (page) => page.getByRole("button", { name: `Continue ${deckName}`, exact: true }).click(),
  },
  {
    operation: "creating a deck in Japanese",
    screen: ["decks", "create", { language: "ja" }],
    save: async (page) => {
      await page.getByRole("textbox", { name: "デッキ名", exact: true }).fill("新しいデッキ");
      await page.getByRole("button", { name: "デッキを作成", exact: true }).click();
    },
    message: "データを保存できませんでした。ストレージの空き容量を確保して再試行してください。",
  },
  {
    operation: "editing a deck",
    screen: ["decks", "edit"],
    save: async (page) => {
      await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Renamed deck");
      await page.getByRole("button", { name: "Save changes", exact: true }).click();
    },
  },
  {
    operation: "changing the tag filter",
    screen: ["browse", "list"],
    save: async (page) => {
      await page.getByRole("button", { name: /Filters/ }).click();
      await page.getByRole("checkbox", { name: "A", exact: true }).locator("..").click();
    },
  },
  {
    operation: "deleting a card",
    screen: ["browse", "list"],
    save: async (page) => {
      await page.getByRole("button", { name: "Open actions for Hello", exact: true }).click();
      await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete card", exact: true }).click();
    },
  },
  {
    operation: "creating a card",
    screen: ["card-forms", "create"],
    save: async (page) => {
      await page.getByRole("textbox", { name: "Front text", exact: true }).fill("Question");
      await page.getByRole("tab", { name: "Back", exact: true }).click();
      await page.getByRole("textbox", { name: "Back text", exact: true }).fill("Answer");
      await page.getByRole("button", { name: "Create card", exact: true }).click();
    },
  },
  {
    operation: "editing a card",
    screen: ["card-forms", "edit"],
    save: async (page) => {
      await page.getByRole("textbox", { name: "Front text", exact: true }).fill("Changed question");
      await page.getByRole("button", { name: "Save changes", exact: true }).click();
    },
  },
  {
    operation: "starting a study session",
    screen: ["study-contracts", "start"],
    save: (page) => page.getByRole("button", { name: /^Start \d+ cards?$/ }).click(),
  },
  {
    operation: "rating a card",
    screen: ["study-contracts", "session"],
    save: (page) => page.getByRole("button", { name: /^Swipe right:/ }).click(),
  },
  {
    operation: "skipping a card",
    screen: ["study-contracts", "session"],
    save: (page) => page.getByRole("button", { name: "Skip", exact: true }).click(),
  },
];

async function fillBrowserStorage(page: Page) {
  await page.evaluate(async () => {
    const path = "/io.ts";
    const { io } = await import(path);
    // The error Firestore gives the caller when IndexedDB has no room for a write.
    const reject = () =>
      Promise.reject(
        Object.assign(new Error("IndexedDB transaction 'Locally write mutations' failed: QuotaExceededError"), {
          code: "unavailable",
        })
      );
    Object.assign(io, {
      createCard: reject,
      editCard: reject,
      deleteCard: reject,
      createDeck: reject,
      editDeck: reject,
      deleteDeck: reject,
      startStudy: reject,
      touchStudySession: reject,
      writeStudyAnswer: reject,
      writeStudySessionPosition: reject,
    });
  });
}

for (const {
  operation,
  screen,
  save,
  message = "The data could not be saved. Free some storage space and try again.",
} of fullStorageSaves) {
  // @case PLAYWRIGHT-DECK-LIST-97 deck-list 57 interaction error
  // @title Ask for free storage space when a save fails because the browser storage is full
  test(`PLAYWRIGHT-DECK-LIST-97 asks for free storage space when ${operation} fails`, async ({ page }) => {
    await test.step("Given: the screen of the operation is open and the browser storage has no room for a write", async () => {
      await open(page, ...screen);
      await fillBrowserStorage(page);
    });
    await test.step("When: the operation is saved", () => save(page));
    await test.step("Then: the message asks for free storage space instead of a connection check", async () => {
      await expect(page.getByRole("alert")).toContainText(message);
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-44 deck-list 46 interaction normal
test("PLAYWRIGHT-DECK-LIST-44 Export preserves every selected card field in one CSV record", async ({ page }) => {
  await test.step("Given: cards with commas, quotes, newlines, tags and Japanese text", async () => {
    await launch(page, "export-fields");
  });
  const before = (await inspect(page)) as {
    cards: { frontText: string; backText: string; tags: string[]; uniqueKey: string }[];
  };
  await test.step("When: Download is selected", async () => {
    await page.getByRole("button", { name: `Open actions for ${deckName}`, exact: true }).click();
    await page.getByRole("menuitem", { name: "Download", exact: true }).click();
  });
  await test.step("Then: the CSV filename and logical records preserve all fields", async () => {
    const result = (await inspect(page)) as { downloads: { fileName: string; content: string }[] };
    expect(result.downloads).toHaveLength(1);
    expect(result.downloads[0]!.fileName).toBe(`${deckName}.csv`);
    const parsed = Papa.parse<string[]>(result.downloads[0]!.content);
    expect(parsed.errors).toEqual([]);
    expect(parsed.data).toEqual(
      before.cards.map((card) => [card.frontText, card.backText, card.tags.join(","), card.uniqueKey])
    );
  });
});

for (const [language, trigger, download, message] of [
  ["en", `Open actions for ${otherName}`, "Download", "This deck has no cards to download."],
  ["ja", `${otherName}の操作を開く`, "ダウンロード", "カードがないため、ダウンロードできません。"],
] as const) {
  // @case PLAYWRIGHT-DECK-LIST-54 deck-list 56 interaction error
  // @title Explain why an empty deck cannot be downloaded
  test(`PLAYWRIGHT-DECK-LIST-54 Download on an empty deck saves no file and says why: ${language}`, async ({
    page,
  }) => {
    await test.step("Given: a deck without cards", async () => {
      await launch(page, "empty-deck", { language });
    });
    const before = await inspect(page);
    await test.step("When: Download is selected", async () => {
      await page.getByRole("button", { name: trigger, exact: true }).click();
      await page.getByRole("menuitem", { name: download, exact: true }).click();
    });
    await test.step("Then: a notification gives the reason and no file or data is written", async () => {
      await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
      expect(await inspect(page)).toEqual(before);
    });
  });
}

// @case PLAYWRIGHT-DECK-IMPORT-01 deck-import 13 interaction normal
// @title Preview a file with the keyboard before saving
test("PLAYWRIGHT-DECK-IMPORT-01 Upload focus outline and preview use normal keyboard order", async ({ page }) => {
  await test.step("Given: upload is focused on the import page", async () => {
    await launch(page, "import");
  });
  const upload = page.getByLabel("Upload a csv file");
  const area = page.locator("label").filter({ has: upload });
  await upload.focus();
  await test.step("When: keyboard focus moves away, back and away again", async () => {
    await expect(upload).toBeFocused();
    await expect(area).toHaveCSS("outline-style", "solid");
    await expect(area).toHaveCSS("outline-width", "2px");
    await expect(area).toHaveCSS("outline-offset", "3px");
    await expect(area).toHaveCSS("opacity", "1");
    await page.keyboard.press("Tab");
    await expect(page.getByText("CSV format", { exact: true })).toBeFocused();
    await expect(area).toHaveCSS("outline-style", "none");
    await page.keyboard.press("Shift+Tab");
    await expect(upload).toBeFocused();
    await expect(area).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Shift+Tab");
    await expect(area).toHaveCSS("outline-style", "none");
  });
  await test.step("When: a valid two-card CSV is selected", async () => {
    await upload.setInputFiles(
      csvFile(
        '"front preview one","back preview one","tag-preview","preview-key-1"\n"front preview two","back preview two","","preview-key-2"',
        "preview.csv"
      )
    );
  });
  await test.step("Then: name, valid count and both sides appear without any save request", async () => {
    await expect(page.getByRole("heading", { level: 2, name: "Review import" })).toBeVisible();
    await expect(page.getByText("preview.csv", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("2 valid", { exact: true })).toBeVisible();
    await expect(page.getByText("front preview one", { exact: true })).toBeVisible();
    await expect(page.getByText("back preview two", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add 2 cards", exact: true })).toBeEnabled();
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
});

// @case PLAYWRIGHT-DECK-IMPORT-29 deck-import 41 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-29 Changing the import step moves the focus to its heading", async ({ page }) => {
  const review = page.getByRole("heading", { name: "Review import", exact: true });
  const upload = page.getByLabel("Upload a csv file");
  await test.step("Given: the import page before anything is chosen", async () => {
    await launch(page, "import");
  });
  await test.step("When: Try this example is activated with Enter", async () => {
    await page.getByRole("button", { name: "Try this example", exact: true }).focus();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: the review heading has the focus and Tab continues to the deck name", async () => {
    await expect(review).toBeFocused();
    await expect(review).toBeInViewport();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toBeFocused();
  });
  await test.step("When: Choose file or example is activated with Enter", async () => {
    await page.getByRole("button", { name: "Choose file or example", exact: true }).focus();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: the file step's heading has the focus and Tab continues to the upload", async () => {
    await expect(page.getByRole("heading", { name: "Choose what to import", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(upload).toBeFocused();
  });
  await test.step("When: a CSV is selected", async () => {
    await upload.setInputFiles(csvFile());
  });
  await test.step("Then: the review heading has the focus again", async () => {
    await expect(review).toBeFocused();
  });
});

for (const [name, row, message] of [
  ["blank key", '"invalid front","invalid back","tag",""', "Unique key is required."],
  ["three columns", '"invalid front","invalid back","key"', "Expected 4 columns, found 3."],
] as const) {
  // @case PLAYWRIGHT-DECK-IMPORT-13 deck-import 25 interaction error
  // @title Reject the entire CSV when required columns are invalid
  test(`PLAYWRIGHT-DECK-IMPORT-13 Invalid CSV blocks all writes: ${name}`, async ({ page }) => {
    await test.step("Given: a valid first row and invalid second row", async () => {
      await launch(page, "import");
    });
    await test.step("When: the CSV is selected", async () => {
      await page
        .getByLabel("Upload a csv file")
        .setInputFiles(csvFile(`"valid front","valid back","","valid-key"\n${row}`));
    });
    await test.step("Then: row diagnostics disable Add without saving the valid part", async () => {
      await expect(page.getByRole("alert")).toContainText("Row 2");
      await expect(page.getByRole("alert")).toContainText(message);
      await expect(page.getByText("1 invalid", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeDisabled();
      expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
    });
  });
}

test("PLAYWRIGHT-DECK-IMPORT-08 Same-path invalid UTF-8 can be selected repeatedly and corrected", async ({
  page,
}, testInfo) => {
  const path = testInfo.outputPath("retry.csv");
  await test.step("Given: a file with invalid UTF-8 bytes", async () => {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, Buffer.from([0x82, 0xa0, 44, 98, 44, 44, 107]));
    await launch(page, "empty");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Import decks", exact: true }).click();
  });
  const upload = page.getByLabel("Upload a csv file");
  await test.step("When: an earlier valid two-card CSV is previewed", async () => {
    await upload.setInputFiles(
      csvFile(
        '"front previous one","back previous one","tag-previous","previous-key-1"\n"front previous two","back previous two","","previous-key-2"',
        "previous.csv"
      )
    );
  });
  await test.step("Then: the previous file has two valid cards and an enabled import action", async () => {
    await expect(page.getByText("2 valid", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add 2 cards", exact: true })).toBeEnabled();
  });
  await test.step("When: the previous selection is replaced with invalid UTF-8", async () => {
    await page.getByRole("button", { name: "Choose file or example", exact: true }).click();
    await upload.setInputFiles({
      name: "invalid.csv",
      mimeType: "text/csv",
      buffer: Buffer.from([0x82, 0xa0, 44, 98, 44, 44, 107]),
    });
  });
  await test.step("Then: encoding errors remove the earlier preview and every Add action", async () => {
    await expect(page.getByRole("alert")).toContainText(
      "This CSV cannot be read as UTF-8. Save it as UTF-8 and select it again."
    );
    await expect(page.getByRole("button", { name: /^Add \d+ cards?$/u })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Review import", exact: true })).toHaveCount(0);
    expect(await inspect(page)).toMatchObject({ decks: [], cards: [], deckWrites: [], cardWrites: [] });
  });
  await test.step("When: the failed preview is left", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
  });
  await test.step("Then: no deck or card was added", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
    expect(await inspect(page)).toMatchObject({ decks: [], cards: [], deckWrites: [], cardWrites: [] });
  });
  await test.step("When: import is opened again", async () => {
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Import decks", exact: true }).click();
  });
  await test.step("Then: preparation still has not started a save", async () => {
    await expect(upload).toBeEnabled();
    expect(await inspect(page)).toMatchObject({ decks: [], cards: [], deckWrites: [], cardWrites: [] });
  });
  for (let attempt = 0; attempt < 2; attempt++) {
    await test.step("When: the same invalid path is selected", async () => {
      await upload.setInputFiles(path);
    });
    await test.step("Then: UTF-8 guidance appears, the native picker resets and cancelling it keeps the guidance", async () => {
      await expect(page.getByRole("alert")).toContainText("This CSV cannot be read as UTF-8.");
      await expect(upload).toHaveValue("");
      await upload.dispatchEvent("cancel");
      await expect(page.getByRole("alert")).toContainText("This CSV cannot be read as UTF-8.");
    });
  }
  await test.step("When: the same file is corrected", async () => {
    await writeFile(path, "corrected front,corrected back,,corrected-key");
    await upload.setInputFiles(path);
  });
  await test.step("Then: the corrected preview is available", async () => {
    await expect(page.getByText("corrected front", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
  });
  await test.step("When: the same file is replaced with a missing unique key", async () => {
    await writeFile(path, "invalid front,back,,");
    await page.getByRole("button", { name: "Choose file or example", exact: true }).click();
    await upload.setInputFiles(path);
  });
  await test.step("Then: validation blocks the invalid content", async () => {
    await expect(page.getByRole("alert")).toContainText("Unique key is required.");
    await expect(page.getByRole("button", { name: "Add 0 cards", exact: true })).toBeDisabled();
  });
  await test.step("When: the same file is corrected again", async () => {
    await writeFile(path, "latest front,latest back,,latest-key");
    await page.getByRole("button", { name: "Choose file or example", exact: true }).click();
    await upload.setInputFiles(path);
  });
  await test.step("Then: latest contents replace stale errors and no save has started", async () => {
    await expect(page.getByText("latest front", { exact: true })).toBeVisible();
    await expect(page.getByText("latest back", { exact: true })).toBeVisible();
    await expect(page.getByText("retry.csv", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
    expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
  });
});

for (const example of [
  {
    label: "Basic",
    file: "basic-sample.csv",
    count: 3,
    row: ["apple", "A round fruit with red, green, or yellow skin", "fruit", "apple-001"],
  },
  {
    label: "Math",
    file: "math-sample.csv",
    count: 2,
    row: ["What is the area of a circle with radius $r$?", "$\\pi r^2$", "math", "circle-area"],
  },
  {
    label: "Markdown",
    file: "markdown-sample.csv",
    count: 2,
    row: ["How do you emphasize text in Markdown?", "Make the **important** words bold.", "md", "markdown-source"],
  },
  {
    label: "Sample deck",
    file: "deck-sample.csv",
    count: 11,
    row: [
      "What is bisect_left?",
      expect.stringContaining("def my_bisect_left(sl, a):\n    lo, hi = 0, len(sl)"),
      "py,binarysearch",
      "test/binarysearch/test_bisect_left.py",
    ],
  },
]) {
  for (const account of ["anonymous", "linked"]) {
    // @case PLAYWRIGHT-DECK-IMPORT-03 deck-import 15 interaction normal
    // @title Export every example as CSV
    // @case PLAYWRIGHT-DECK-IMPORT-21 deck-import 33 interaction normal
    // @title Suggest the original deck name for each example
    test(`PLAYWRIGHT-DECK-IMPORT-03 PLAYWRIGHT-DECK-IMPORT-05 PLAYWRIGHT-DECK-IMPORT-21 Full example selection and import: ${example.label}, ${account}`, async ({
      page,
    }) => {
      await test.step("Given: the selected account can preview built-in examples", async () => {
        await launch(page, "import", { account });
      });
      await test.step("When: the example's source is opened and downloaded", async () => {
        await page.getByRole("button", { name: example.label, exact: true }).click();
        await page.getByText("View CSV source", { exact: true }).click();
        await page.getByRole("button", { name: "Download CSV", exact: true }).click();
      });
      const result = (await inspect(page)) as { downloads: { fileName: string; content: string }[] };
      const csv = result.downloads[0]!.content;
      const parsed = Papa.parse<string[]>(csv);
      await test.step("Then: download and displayed source preserve each documented field", async () => {
        expect(result.downloads).toHaveLength(1);
        expect(result.downloads[0]!.fileName).toBe(example.file);
        const displayed = await page.locator("details[data-import-sample] code").textContent();
        expect(displayed?.replaceAll("\r\n", "\n")).toBe(csv.replaceAll("\r\n", "\n"));
        expect(parsed.errors).toEqual([]);
        expect(parsed.data).toContainEqual(example.row);
        expect(parsed.data).toHaveLength(example.count);
        expect(parsed.data.every((row) => row.length === 4 && row[3] !== "")).toBe(true);
      });
      await test.step("When: the example is previewed", async () => {
        await page.getByRole("button", { name: "Try this example", exact: true }).click();
      });
      await test.step("Then: all previewed rows retain both sides and keys before saving", async () => {
        await expect(page.getByRole("heading", { name: "Review import", exact: true })).toBeVisible();
        await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(example.file);
        await expect(page.getByText(`${example.count} valid`, { exact: true })).toBeVisible();
        for (const row of parsed.data.slice(0, 3))
          await expect(page.getByText(`Unique key: ${row[3]}`, { exact: true })).toBeVisible();
        expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
      });
      await test.step("When: choosing again and reopening the same example", async () => {
        await page.getByRole("button", { name: "Choose file or example", exact: true }).click();
        await expect(page.getByRole("button", { name: "Basic", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Sample deck", exact: true })).toBeVisible();
        await page.getByRole("button", { name: example.label, exact: true }).click();
        await page.getByRole("button", { name: "Try this example", exact: true }).click();
      });
      await test.step("Then: re-previewing retains the key without creating a deck", async () => {
        await expect(page.getByText(`Unique key: ${parsed.data[0]![3]}`, { exact: true })).toBeVisible();
        expect((await inspect(page)) as unknown).toMatchObject({ deckWrites: [], cardWrites: [] });
      });
      await test.step("When: Add explicitly confirms the example import", async () => {
        await page.getByRole("button", { name: `Add ${example.count} cards`, exact: true }).click();
      });
      await test.step("Then: the imported deck and every card field are available through the real store and route", async () => {
        await expect(page.getByRole("heading", { level: 1, name: example.file, exact: true })).toBeVisible();
        await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText(
          `Imported ${example.count} cards.`
        );
        const snapshot = (await inspect(page)) as {
          decks: { name: string; id: string }[];
          cards: { deckId: string; frontText: string; backText: string; tags: string[]; uniqueKey: string }[];
        };
        const imported = snapshot.decks.filter((deck) => deck.name === example.file);
        expect(imported).toHaveLength(1);
        await expect(page).toHaveURL(`/deck/${imported[0]!.id}`);
        const importedCards = snapshot.cards.filter((card) => card.deckId === imported[0]!.id);
        const byKey = (left: string[], right: string[]) => left[3]!.localeCompare(right[3]!);
        // CSV identity is the unique key; the store's display order is independent of file order.
        expect(
          importedCards
            .map((card) => [card.frontText, card.backText, card.tags.join(","), card.uniqueKey])
            .toSorted(byKey)
        ).toEqual(parsed.data.toSorted(byKey));
        await expect(page.getByRole("article")).toHaveCount(example.count);
      });
    });
  }
}

for (const { label, count, row } of [
  { label: "基本", count: 3, row: ["apple", "りんご", "果物", "apple-001"] },
  { label: "数式", count: 2, row: ["半径 $r$ の円の面積は？", "$\\pi r^2$", "math", "circle-area"] },
  {
    label: "マークダウン",
    count: 2,
    row: ["Markdownで強調するには？", "**重要**な語句を強調します。", "md", "markdown-source"],
  },
]) {
  // @case PLAYWRIGHT-DECK-IMPORT-31 deck-import 43 interaction normal
  // @title Show examples in the display language and keep imported ones as added
  test(`PLAYWRIGHT-DECK-IMPORT-31 The Japanese example stays Japanese after switching to English: ${label}`, async ({
    page,
  }) => {
    const importedRows = async () => {
      const { cards } = (await inspect(page)) as {
        cards: { frontText: string; backText: string; tags: string[]; uniqueKey: string }[];
      };
      return cards.map((card) => [card.frontText, card.backText, card.tags.join(","), card.uniqueKey]);
    };
    await test.step("Given: the examples on the Japanese import page", async () => {
      await launch(page, "import", { language: "ja" });
    });
    await test.step("When: an example is downloaded and previewed", async () => {
      await page.getByRole("button", { name: label, exact: true }).click();
      await page.getByRole("button", { name: "CSVをダウンロード", exact: true }).click();
      await page.getByRole("button", { name: "この例で試す", exact: true }).click();
    });
    await test.step("Then: the download has the Japanese card and the preview is ready to add", async () => {
      const { downloads } = (await inspect(page)) as { downloads: { content: string }[] };
      expect(downloads).toHaveLength(1);
      expect(Papa.parse<string[]>(downloads[0]!.content).data).toContainEqual(row);
      await expect(page.getByText(`一意キー: ${row[3]}`, { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: `${count}枚のカードを追加`, exact: true })).toBeEnabled();
    });
    await test.step("When: the example is added and the language changes to English", async () => {
      await page.getByRole("button", { name: `${count}枚のカードを追加`, exact: true }).click();
      await expect(page).toHaveURL(/\/deck\/[^/]+$/);
      expect(await importedRows()).toContainEqual(row);
      await callScenario(page, "decks", "setLanguage", "en");
    });
    await test.step("Then: the English screen still has the Japanese card", async () => {
      await expect(page.getByRole("button", { name: "Study history", exact: true })).toBeVisible();
      expect(await importedRows()).toContainEqual(row);
    });
  });
}

for (const [key, path] of [
  ["s", "/settings"],
  ["i", "/import"],
] as const) {
  // @case PLAYWRIGHT-DECK-LIST-49 deck-list 51 interaction normal
  // @title Open settings and import by keyboard
  test(`PLAYWRIGHT-DECK-LIST-49 Deck list shortcut ${key} opens ${path} without changing saved data`, async ({
    page,
  }) => {
    await test.step("Given: a populated deck list", async () => {
      await launch(page);
    });
    const before = await inspect(page);
    await test.step("When: the list shortcut is pressed", async () => {
      await page.keyboard.press(key);
    });
    await test.step("Then: the requested real route opens and data stay unchanged", async () => {
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(
        page.getByRole("heading", { name: key === "s" ? "Settings" : "Add a deck", exact: true })
      ).toBeVisible();
      expect(await inspect(page)).toEqual(before);
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-08 deck-list 8 interaction normal
// @title Open study history
test("PLAYWRIGHT-DECK-LIST-08 The header opens study history", async ({ page }) => {
  await test.step("Given: a populated deck list", async () => {
    await launch(page);
  });
  await test.step("When: the header's Study history button is activated", async () => {
    await page.getByRole("button", { name: "Study history", exact: true }).click();
  });
  await test.step("Then: the real history route and date range controls appear", async () => {
    await expect(page.getByRole("heading", { name: "Study history", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "30 days", exact: true })).toBeVisible();
  });
});

test("PLAYWRIGHT-DECK-LIST-06 Aggregate review counts retain the five-due five-new display variant", async ({
  page,
}) => {
  await test.step("Given: due and new cards across three loaded decks", async () => {
    await launch(page, "aggregate-review");
  });
  await test.step("When: About counts is opened", async () => {
    await expect(page.getByRole("region", { name: "Decks", exact: true })).toBeVisible();
    await page.getByText("About counts", { exact: true }).click();
  });
  await test.step("Then: the aggregate and explanatory text are displayed", async () => {
    await expect(page.getByText("5 due · 5 new", { exact: true })).toBeVisible();
    await expect(page.getByText("Counts use data currently held on this device and saved filters.")).toBeVisible();
  });
});

// @case PLAYWRIGHT-DECK-LIST-24 deck-list 24 interaction normal
// @title Retain menu actions across focus changes
test("PLAYWRIGHT-DECK-LIST-24 Arrow navigation can execute Edit without transient menu closure", async ({ page }) => {
  await test.step("Given: an unstarted deck menu", async () => {
    await launch(page);
    await page.getByRole("button", { name: `Open actions for ${otherName}`, exact: true }).click();
    await page.getByRole("menuitem", { name: "View", exact: true }).focus();
  });
  await test.step("When: two arrow presses reach Edit and Enter activates it", async () => {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Edit", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: the selected deck editor opens", async () => {
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(otherName);
  });
});

// @case PLAYWRIGHT-DECK-LIST-26 deck-list 26 interaction normal
// @title Keep a menu closed when actions become available again
test("PLAYWRIGHT-DECK-LIST-26 A menu closes when its deck becomes pending and remains closed after recovery", async ({
  page,
}) => {
  await test.step("Given: an open active-deck menu and a held Continue operation", async () => {
    await launch(page, "continue-failure");
    await page.getByRole("button", { name: `Open actions for ${deckName}`, exact: true }).click();
    await expect(page.getByRole("menu")).toBeVisible();
  });
  const trigger = page.getByRole("button", { name: `Open actions for ${deckName}`, exact: true });
  await test.step("When: the existing Continue control receives activation without moving menu focus", async () => {
    await page.getByRole("button", { name: `Continue ${deckName}`, exact: true }).dispatchEvent("click");
  });
  await test.step("Then: pending disables its trigger and closes the existing menu", async () => {
    await expect(trigger).toBeDisabled();
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
  await test.step("When: the session ends on another device before the operation settles", async () => {
    await callScenario(page, "decks", "endSessionElsewhere");
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the list stays and enabling the trigger does not reopen its old menu", async () => {
    await expect(trigger).toBeEnabled();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-IMPORT-05 deck-import 5 interaction error
// @title Translate diagnostics without changing user content
test("PLAYWRIGHT-IMPORT-05 A combined diagnostic list translates every safe message and retains user context", async ({
  page,
}) => {
  await test.step("Given: all known parser diagnostic categories and an unknown category", async () => {
    await launch(page, "import-all-diagnostics");
    await expect(page.getByRole("alert")).toContainText('uniqueKey "自作キー" is duplicated');
  });
  await test.step("When: language changes to Japanese", async () => {
    await callScenario(page, "decks", "setLanguage", "ja");
  });
  await test.step("Then: all translated messages and the original context appear without internals", async () => {
    for (const text of [
      "一意キー「自作キー」がファイル内で重複しています。",
      "ユーザー入力",
      "列数は4列である必要があります（現在は2列）。",
      "CSVファイルが空です。",
      "フィールドの閉じ引用符の形式が正しくありません。",
      "CSVを解析できませんでした。形式を確認してください。",
    ])
      await expect(page.getByRole("alert")).toContainText(text);
    await expect(page.getByRole("alert")).not.toContainText("private diagnostic");
  });
});

for (const due of [0, 1]) {
  // @case PLAYWRIGHT-DECK-LIST-16 deck-list 16 interaction normal
  // @title Distinguish review and new study
  test(`PLAYWRIGHT-DECK-LIST-16 Primary action distinguishes ${due} due and two new cards`, async ({ page }) => {
    await test.step("Given: a deck with two new cards and the stated due count", async () => {
      await launch(page, due ? "primary-review" : "primary-new");
    });
    await test.step("When: the primary action is activated", async () => {
      await page
        .getByRole("button", { name: due ? `Review ${deckName}` : `Study new cards in ${deckName}`, exact: true })
        .click();
    });
    await test.step("Then: the selected deck's study setup reflects both groups", async () => {
      await expect(page.getByRole("heading", { name: deckName, exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: `Start ${due + 2} cards`, exact: true })).toBeEnabled();
      expect((await inspect(page)) as unknown).toMatchObject({ studyRequests: [] });
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-50 deck-list 52 interaction normal
test("PLAYWRIGHT-DECK-LIST-50 Keyboard Review opens existing settings without saving the deck or starting a study", async ({
  page,
}) => {
  await test.step("Given: the loaded deck has one due and one new card", async () => {
    await launch(page, "one-review");
    await expect(page.getByText("1 due · 1 new", { exact: true })).toHaveCount(2);
  });
  const before = await inspect(page);
  await test.step("When: counts are explained and Review is activated with Enter", async () => {
    await page.getByText("About counts", { exact: true }).click();
    await expect(page.getByText("Counts use data currently held on this device and saved filters.")).toBeVisible();
    await page.getByRole("button", { name: `Review ${deckName}`, exact: true }).focus();
    await page.keyboard.press("Enter");
  });
  await test.step("Then: the selected deck's start route is shown with all data unchanged", async () => {
    await expect(page).toHaveURL(/\/deck\/contract-deck\/start$/);
    await expect(page.getByRole("heading", { name: deckName, exact: true })).toBeVisible();
    expect(await inspect(page)).toEqual(before);
  });
});

// @case PLAYWRIGHT-DECK-LIST-75 deck-list 77 render normal
test("PLAYWRIGHT-DECK-LIST-75 Primary actions keep an outline in forced colors", async ({ page }) => {
  await test.step("Given: the browser forces the system's high contrast colors", () =>
    page.emulateMedia({ forcedColors: "active" }));
  await test.step("When: a deck being studied and an unstarted deck are listed", () => launch(page, "active"));
  for (const action of [`Continue ${deckName}`, `Study ${otherName}`])
    await test.step(`Then: ${action} has an outline that stands out from its deck`, async () => {
      expect(
        (await controlContrast(page.getByRole("button", { name: action, exact: true }))).edge
      ).toBeGreaterThanOrEqual(3);
    });
});

for (const [language, addCards, study, emptyCount, createDescription] of [
  ["en", `Add cards to ${otherName}`, `Study ${deckName}`, "0 cards", `Add a card to ${otherName}.`],
  ["ja", `${otherName}にカードを追加`, `${deckName}を学習`, "0枚", `${otherName}にカードを追加します。`],
] as const) {
  // @case PLAYWRIGHT-DECK-LIST-51 deck-list 53 interaction normal
  // @title Create a card in an empty deck
  test(`PLAYWRIGHT-DECK-LIST-51 An empty deck offers Add cards instead of Study: ${language}`, async ({ page }) => {
    await test.step("Given: one deck with cards and one empty deck, neither being studied", async () => {
      await launch(page, "empty-deck", { language });
    });
    const empty = page.getByRole("article", { name: otherName });
    const filled = page.getByRole("article", { name: deckName });
    const before = await inspect(page);
    await test.step("Given: the empty deck offers Add cards and the other deck keeps Study", async () => {
      await expect(empty.getByText(emptyCount, { exact: true })).toBeVisible();
      await expect(empty.getByRole("button", { name: addCards, exact: true })).toBeEnabled();
      await expect(empty.getByRole("button", { name: /^Study |を学習$/ })).toHaveCount(0);
      await expect(filled.getByRole("button", { name: study, exact: true })).toBeEnabled();
      await expect(filled.getByRole("button", { name: /Add cards|カードを追加/ })).toHaveCount(0);
    });
    await test.step("When: Add cards is chosen on the empty deck", async () => {
      await empty.getByRole("button", { name: addCards, exact: true }).click();
    });
    await test.step("Then: card creation opens for that deck without writes", async () => {
      await expect(page).toHaveURL(/\/deck\/other-deck\/card\/new$/);
      await expect(page.getByText(createDescription, { exact: true })).toBeVisible();
      expect(await inspect(page)).toEqual(before);
    });
  });
}

for (const [variant, rows] of [
  [
    "empty-deck",
    [
      [deckName, "5枚", `${deckName}を学習`],
      [otherName, "0枚", `${otherName}にカードを追加`],
    ],
  ],
  [
    "review",
    [
      [deckName, "復習 2 件 · 新規 3 件", `${deckName}を復習`],
      [otherName, "復習 0 件 · 新規 1 件", `${otherName}の新規カードを学習`],
    ],
  ],
] as const) {
  // @case PLAYWRIGHT-DECK-LIST-52 deck-list 54 render normal
  // @title Keep primary actions beside counts on mobile
  test(`PLAYWRIGHT-DECK-LIST-52 The primary action shares the count row on a phone: ${variant}`, async ({ page }) => {
    await test.step("Given: a 375x812 screen", async () => {
      await page.setViewportSize({ width: 375, height: 812 });
    });
    await test.step("When: the deck list opens in Japanese", async () => {
      await launch(page, variant, { language: "ja" });
    });
    for (const [name, count, action] of rows) {
      await test.step(`Then: ${action} sits to the right of the count without overlap`, async () => {
        const row = page.getByRole("article", { name, exact: true });
        const button = row.getByRole("button", { name: action, exact: true });
        await expect(button).toBeVisible();
        const countBox = (await row.getByText(count, { exact: true }).boundingBox())!;
        const actionBox = (await button.boundingBox())!;
        expect(actionBox.height).toBeGreaterThanOrEqual(44);
        expect(countBox.y).toBeGreaterThanOrEqual(actionBox.y);
        expect(countBox.y + countBox.height).toBeLessThanOrEqual(actionBox.y + actionBox.height);
        expect(actionBox.x).toBeGreaterThanOrEqual(countBox.x + countBox.width);
        expect(actionBox.x + actionBox.width).toBeLessThanOrEqual(375);
      });
    }
  });
}

// @case PLAYWRIGHT-DECK-LIST-53 deck-list 55 interaction normal
test("PLAYWRIGHT-DECK-LIST-53 route shortcuts wait until the deletion dialog closes", async ({ page }) => {
  const dialog = page.getByRole("alertdialog", { name: "Delete deck?" });
  await test.step("Given: the deletion of a deck waits for confirmation", async () => {
    await launch(page);
    await page.getByRole("button", { name: `Open actions for ${deckName}`, exact: true }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
  });
  const before = await inspect(page);
  await test.step("When: the Settings and Import shortcuts are pressed", async () => {
    await page.keyboard.press("s");
    await page.keyboard.press("i");
  });
  await test.step("Then: the dialog stays open on the deck list without writes", async () => {
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    expect(await inspect(page)).toEqual(before);
  });
  await test.step("When: the deletion is canceled and both keys are pressed with Ctrl, Meta and Alt", async () => {
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    for (const modifier of ["Control", "Meta", "Alt"]) {
      await page.keyboard.press(`${modifier}+s`);
      await page.keyboard.press(`${modifier}+i`);
    }
  });
  await test.step("Then: the deck list stays open", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Decks", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });
  await test.step("When: the Settings shortcut is pressed again", () => page.keyboard.press("s"));
  await test.step("Then: Settings opens", () => expect(page).toHaveURL(/\/settings$/));
});
