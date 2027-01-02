import { callScenario, expect, open, test } from "./fixtures";
import type { Page } from "@playwright/test";

const launch = (page: Page, variant: string, params: Record<string, string> = {}) =>
  open(page, "decks", variant, params);
const inspect = (page: Page) =>
  callScenario<{
    decks: { id: string; name: string; category: string }[];
    cards: unknown[];
    sessions: unknown[];
    requests: { name: string; args: unknown[] }[];
    deckWrites: { args: [string, { id: string }] }[];
  }>(page, "decks", "inspect");
const csv = (
  text = '"Question, 日本語","Answer ""quoted""\ncontinued �","one,two",unique-key\n',
  name = "contract.csv"
) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });

for (const account of ["anonymous", "linked"]) {
  // @document integration/playwright/deck-create Deck Create Playwright Integration | Check creating a deck, validation and navigation after saving. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-DECK-CREATE-05 deck-create 7 interaction normal
  test(`PLAYWRIGHT-DECK-CREATE-05 creates an empty deck and restores its fields for ${account}`, async ({ page }) => {
    await test.step("Given: the account can create a deck with a new name and format", async () => {
      await launch(page, "create", { account });
    });
    await test.step("When: the user enters the name and format and confirms creation", async () => {
      await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Contract deck");
      await page.getByRole("combobox").selectOption("raw");
      await expect(page.getByRole("radio")).toHaveCount(0);
      await expect(page.getByText("Convert line breaks", { exact: true })).toHaveCount(0);
      await page.getByRole("button", { name: "Create deck", exact: true }).click();
    });
    await test.step("Then: creation feedback accompanies exactly one empty deck", async () => {
      await expect(page.getByRole("status").filter({ hasText: "Created deck" })).toContainText("Contract deck");
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await expect(page.getByRole("article", { name: "Contract deck", exact: true })).toContainText("0 cards");
      expect((await inspect(page)).decks.filter(({ name }) => name === "Contract deck")).toHaveLength(1);
    });
    await test.step("When: the created deck is reopened for editing", async () => {
      await page.getByRole("button", { name: "Open actions for Contract deck", exact: true }).click();
      await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
    });
    await test.step("Then: the saved name and format are editable without legacy settings", async () => {
      await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Contract deck");
      await expect(page.getByRole("combobox")).toHaveValue("raw");
      await expect(page.getByText("More settings", { exact: true })).toHaveCount(0);
    });
  });
}

// @case PLAYWRIGHT-DECK-CREATE-06 deck-create 8 interaction error
test("PLAYWRIGHT-DECK-CREATE-06 retains input after a delayed create rejection without reporting success", async ({
  page,
}) => {
  await test.step("Given: a linked account with valid deck fields and a delayed save response", async () => {
    await launch(page, "create", { account: "linked" });
    await callScenario(page, "decks", "prepareDelayedCreate");
    await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Rejected deck");
    await page.getByRole("combobox").selectOption("raw");
  });
  await test.step("When: creation is confirmed while the response remains pending", async () => {
    await page.getByRole("button", { name: "Create deck", exact: true }).click();
  });
  await test.step("Then: no success notification or available deck appears", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Created deck" })).toHaveCount(0);
  });
  await test.step("When: the save response rejects", async () => {
    await callScenario(page, "decks", "reject");
  });
  await test.step("Then: failure preserves the draft and permits an explicit retry", async () => {
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Rejected deck");
    await expect(page.getByRole("combobox")).toHaveValue("raw");
    expect((await inspect(page)).deckWrites).toHaveLength(1);
    expect((await inspect(page)).decks.some(({ name }) => name === "Rejected deck")).toBe(false);
  });
});

const leaveCreation = (page: Page) =>
  page.getByRole("alertdialog", { name: "Leave while the deck is being created?", exact: true });
const startDelayedCreation = async (page: Page) => {
  await launch(page, "create", { account: "linked" });
  await callScenario(page, "decks", "prepareDelayedCreate");
  await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Pending deck");
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toBeDisabled();
};

// @case PLAYWRIGHT-DECK-CREATE-49 deck-create 51 interaction normal
test("PLAYWRIGHT-DECK-CREATE-49 leaving a pending creation is explained and keeps the creation running", async ({
  page,
}) => {
  await test.step("Given: a linked account is creating a deck with a delayed response", () =>
    startDelayedCreation(page));
  await test.step("When: the user tries to leave through the header", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
  });
  await test.step("Then: the confirmation offers to stay or leave and says that creation is not cancelled", async () => {
    await expect(leaveCreation(page)).toHaveAccessibleDescription(
      "Leaving does not cancel the creation that has started. If you leave, this page will not report the result or open the new deck."
    );
    await expect(page.getByRole("button", { name: "Stay on this page", exact: true })).toBeFocused();
  });
  await test.step("When: the user stays", async () => {
    await page.getByRole("button", { name: "Stay on this page", exact: true }).click();
  });
  await test.step("Then: the creation form stays open with the same creation pending", async () => {
    await expect(leaveCreation(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/deck\/new$/);
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Pending deck");
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toBeDisabled();
  });
  await test.step("When: the user leaves and the creation succeeds", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: "Leave page", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the deck list stays open with the new deck and without a completion message", async () => {
    await expect(page.getByRole("article", { name: "Pending deck", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("status", { name: "Toast notifications" })).not.toContainText("Created deck");
    expect((await inspect(page)).deckWrites).toHaveLength(1);
  });
});

// @case PLAYWRIGHT-DECK-CREATE-50 deck-create 52 interaction normal
test("PLAYWRIGHT-DECK-CREATE-50 completes a pending creation over an unanswered leave confirmation", async ({
  page,
}) => {
  await test.step("Given: a leave confirmation is open during a delayed creation", async () => {
    await startDelayedCreation(page);
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(leaveCreation(page)).toBeVisible();
  });
  await test.step("When: the creation succeeds before the user answers", async () => {
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the confirmation closes and the new deck opens with its completion message", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Pending deck", exact: true })).toBeVisible();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText(
      "Created deck “Pending deck”."
    );
  });
});

// @case PLAYWRIGHT-DECK-CREATE-51 deck-create 53 interaction error
test("PLAYWRIGHT-DECK-CREATE-51 returns to the unsaved-changes confirmation when a pending creation fails", async ({
  page,
}) => {
  await test.step("Given: a leave confirmation is open during a delayed creation", async () => {
    await startDelayedCreation(page);
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(leaveCreation(page)).toBeVisible();
  });
  await test.step("When: the creation fails before the user answers", async () => {
    await callScenario(page, "decks", "reject");
  });
  await test.step("Then: the confirmation warns about losing the draft again", async () => {
    await expect(
      page.getByRole("alertdialog", { name: "Discard unsaved changes?", exact: true })
    ).toHaveAccessibleDescription("Your changes will be lost if you leave this page.");
    await expect(page.getByRole("button", { name: "Discard changes", exact: true })).toBeVisible();
  });
  await test.step("When: the user keeps editing", async () => {
    await page.getByRole("button", { name: "Keep editing", exact: true }).click();
  });
  await test.step("Then: the draft remains and can be submitted again", async () => {
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Pending deck");
    await expect(page.getByRole("button", { name: "Create deck", exact: true })).toBeEnabled();
  });
});

// @document integration/playwright/deck-edit Deck Edit Playwright Integration | Check editing deck details while retaining unrelated preferences. [AGENTS](./AGENTS.md)
// @case PLAYWRIGHT-DECK-EDIT-08 deck-edit 11 interaction normal
test("PLAYWRIGHT-DECK-EDIT-08 saves editable fields while keeping card content and legacy metadata", async ({
  page,
}) => {
  await test.step("Given: a deck with existing card content is open for editing", async () => {
    await launch(page, "edit");
  });
  const before = await inspect(page);
  await test.step("When: the user changes the name and display format and saves", async () => {
    await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Changed contract");
    await page.getByRole("combobox").selectOption("raw");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
  });
  await test.step("Then: the list shows success and reopening restores both fields", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Updated deck" })).toBeVisible();
    await page.getByRole("button", { name: "Open actions for Changed contract", exact: true }).click();
    await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Changed contract");
    await expect(page.getByRole("combobox")).toHaveValue("raw");
    await expect(page.getByText("More settings", { exact: true })).toHaveCount(0);
    expect((await inspect(page)).cards).toEqual(before.cards);
  });
});

// @case PLAYWRIGHT-DECK-EDIT-51 deck-edit 20 interaction normal
test("PLAYWRIGHT-DECK-EDIT-51 a deck saved with a language alias keeps it, and each language is offered once", async ({
  page,
}) => {
  const format = page.getByRole("combobox", { name: "Display format" });
  await test.step("Given: a deck whose saved display format is golang, another name of go", async () => {
    await launch(page, "edit-alias");
  });
  await test.step("When: the deck editor is displayed", async () => {
    await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Japanese verbs");
  });
  await test.step("Then: golang is selected and takes the place of go, and no other language is listed twice", async () => {
    await expect(format).toHaveValue("golang");
    expect(
      await format.evaluate((select: HTMLSelectElement) => Array.from(select.options, (option) => option.value))
    ).toEqual([
      "",
      "raw",
      "math",
      "c",
      "cpp",
      "csharp",
      "css",
      "golang",
      "html",
      "java",
      "javascript",
      "jsx",
      "json",
      "kotlin",
      "markdown",
      "php",
      "python",
      "ruby",
      "rust",
      "shell",
      "sql",
      "swift",
      "typescript",
      "tsx",
      "yaml",
      "haskell",
    ]);
  });
  await test.step("When: only the name is changed and saved", async () => {
    await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Renamed contract");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
  });
  await test.step("Then: the saved deck has the new name and keeps golang", async () => {
    await expect(page.getByRole("status").filter({ hasText: "Updated deck" })).toBeVisible();
    expect((await inspect(page)) as unknown).toMatchObject({
      decks: [{ name: "Renamed contract", category: "golang" }, { name: "Other deck" }],
    });
  });
});

for (const change of ["dismiss", "replace"]) {
  // @case PLAYWRIGHT-DECK-EDIT-06 deck-edit 9 interaction normal
  test(`PLAYWRIGHT-DECK-EDIT-06 keeps the navigation dialog focused when notifications ${change}`, async ({ page }) => {
    await test.step("Given: an unsaved deck name and a visible background notification", async () => {
      await launch(page, "edit");
      await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Unsaved contract");
      await callScenario(page, "decks", "notification", "replace");
    });
    await test.step("When: the user attempts to leave and the notification changes", async () => {
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await page.getByRole("button", { name: "Keep editing", exact: true }).focus();
      await callScenario(page, "decks", "notification", change);
    });
    await test.step("Then: Keep editing remains focused and restores the unchanged draft", async () => {
      const keep = page.getByRole("button", { name: "Keep editing", exact: true });
      await expect(keep).toBeFocused();
      await keep.click({ trial: true });
      await keep.press("Enter");
      await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("Unsaved contract");
      await expect(page).toHaveURL(/\/edit$/);
    });
  });
}

// @case PLAYWRIGHT-DECK-EDIT-50 deck-edit 53 interaction normal
test("PLAYWRIGHT-DECK-EDIT-50 a save continues after leaving, as the confirmation explains", async ({ page }) => {
  await test.step("Given: a renamed deck is saving with a delayed response", async () => {
    await launch(page, "edit", { account: "linked" });
    await callScenario(page, "decks", "prepareDelayedEdit");
    await page.getByRole("textbox", { name: "Deck name", exact: true }).fill("Renamed contract");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(page.getByRole("button", { name: "Saving…", exact: true })).toBeDisabled();
  });
  await test.step("When: the user tries to leave through the header", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
  });
  await test.step("Then: the confirmation says that the save continues and its result is announced", async () => {
    await expect(
      page.getByRole("alertdialog", { name: "Leave while your changes are being saved?", exact: true })
    ).toHaveAccessibleDescription(
      "Leaving does not cancel the save. A notification will tell you whether your changes were saved."
    );
  });
  await test.step("When: the user leaves and the save succeeds", async () => {
    await page.getByRole("button", { name: "Leave page", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the deck list shows the new name and the saved-deck notification", async () => {
    await expect(page.getByRole("article", { name: "Renamed contract", exact: true })).toBeVisible();
    await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText(
      "Updated deck “Renamed contract”."
    );
  });
});

for (const action of ["Create deck", "Import decks"]) {
  // @document integration/playwright/deck-list Deck List Playwright Integration | Check deck actions, counts, study availability, keyboard navigation and recovery. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-DECK-LIST-36 deck-list 38 interaction normal
  // @title Create or import through an empty list
  test(`PLAYWRIGHT-DECK-LIST-36 empty lists offer ${action} through Add`, async ({ page }) => {
    await test.step("Given: no decks and sample creation disabled", async () => {
      await launch(page, "empty");
    });
    await test.step("When: Add opens and the keyboard selects the requested action", async () => {
      await page.getByRole("button", { name: "Add", exact: true }).click();
      await page.getByRole("menuitem", { name: action, exact: true }).press("Enter");
    });
    await test.step("Then: the requested screen opens without creating a deck", async () => {
      await expect(
        page.getByRole("heading", { name: action === "Create deck" ? "Create deck" : "Add a deck", exact: true })
      ).toBeVisible();
      expect((await inspect(page)).deckWrites).toEqual([]);
    });
  });
}

for (const exit of ["navigation", "account"]) {
  // @case PLAYWRIGHT-DECK-LIST-46 deck-list 48 interaction normal
  // @title Ignore late Continue results after navigation or account changes
  test(`PLAYWRIGHT-DECK-LIST-46 delayed Continue cannot leave the current ${exit} destination`, async ({ page }) => {
    await test.step("Given: Continue is waiting for a linked account's saved session", async () => {
      await launch(page, "continue-success", { account: "linked" });
      await page.getByRole("button", { name: "Continue Japanese verbs", exact: true }).click();
      await expect(page.getByRole("button", { name: "Continue Japanese verbs", exact: true })).toBeDisabled();
    });
    await test.step("When: the user leaves or changes account before the old response arrives", async () => {
      if (exit === "navigation") await page.getByRole("button", { name: "Open settings", exact: true }).click();
      else await callScenario(page, "decks", "accountChanged");
      await callScenario(page, "decks", "finish");
    });
    await test.step("Then: the old deck's study route never replaces the current screen", async () => {
      await expect(page).not.toHaveURL(/\/study$/);
      if (exit === "navigation")
        await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
      else await expect(page.getByRole("heading", { name: "No decks yet", exact: true })).toBeVisible();
    });
  });
}

for (const variant of ["no-held", "no-matches", "future"]) {
  // @case PLAYWRIGHT-DECK-LIST-33 deck-list 35 interaction normal
  // @title Distinguish empty data from synchronization and completion
  test(`PLAYWRIGHT-DECK-LIST-33 distinguishes zero-review reason ${variant} without declaring completion`, async ({
    page,
  }) => {
    await test.step("Given: a deck with the specified zero-review state", async () => {
      await launch(page, variant);
    });
    await test.step("When: the user expands the zero-review explanation", async () => {
      await page.getByText("No due or new cards", { exact: true }).click();
    });
    await test.step("Then: the explanation and available next action reflect held data", async () => {
      await expect(
        page.getByText(
          variant === "no-held"
            ? "No cards held on this device"
            : variant === "no-matches"
              ? "No cards match saved filters"
              : "Next review: Jul 2, 2026, 12:00 PM",
          { exact: true }
        )
      ).toBeVisible();
      await expect(
        page.getByRole("button", {
          name: variant === "no-held" ? "Add cards to Japanese verbs" : "Study Japanese verbs",
          exact: true,
        })
      ).toBeEnabled();
      await expect(page.getByText("Study completed", { exact: true })).toHaveCount(0);
    });
  });
}

for (const kind of ["disabled", "cards", "filter", "deck"]) {
  // @case PLAYWRIGHT-DECK-LIST-35 deck-list 37 interaction normal
  // @title Refresh review counts on state changes and page return
  // @case PLAYWRIGHT-DECK-LIST-34 deck-list 36 render normal
  // @title Hide counts while preserving actions with scheduling off
  test(`PLAYWRIGHT-DECK-LIST-35 PLAYWRIGHT-DECK-LIST-34 recomputes review information after ${kind} changes`, async ({
    page,
  }) => {
    await test.step("Given: review counts from the current loaded card data", async () => {
      await launch(page, "review");
    });
    const before = await inspect(page);
    await test.step("When: the corresponding application state changes", async () => {
      await callScenario(page, "decks", "changeReviewState", kind);
    });
    await test.step("Then: displayed review state updates without starting or moving study", async () => {
      if (kind === "disabled") {
        await expect(page.getByText(/\d+ due · \d+ new/)).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Study Japanese verbs", exact: true })).toBeEnabled();
      }
      if (kind === "cards")
        await expect(page.getByRole("article", { name: "Japanese verbs", exact: true })).toContainText("0 due · 5 new");
      if (kind === "filter") await expect(page.getByText("No due or new cards", { exact: true })).toHaveCount(2);
      if (kind === "deck")
        await expect(page.getByRole("article", { name: "Renamed Japanese verbs", exact: true })).toBeVisible();
      const after = await inspect(page);
      expect(after.sessions).toEqual(before.sessions);
      expect(after.requests).toEqual(before.requests);
    });
  });
}

for (const account of ["anonymous", "linked"]) {
  // @document integration/playwright/deck-import Deck Import Playwright Integration | Check file and example previews, validation, accessible controls, saving and retry. [AGENTS](./AGENTS.md)
  // @case PLAYWRIGHT-DECK-IMPORT-05 deck-import 17 interaction normal
  // @title Import CSV and example decks with accurate counts
  test(`PLAYWRIGHT-DECK-IMPORT-05 imports CSV fields and exposes the result for ${account}`, async ({ page }) => {
    await test.step("Given: a valid CSV containing Japanese, quotes, a newline, two tags and a literal replacement character", async () => {
      await launch(page, "import", { account });
      await page.getByLabel("Upload a csv file").setInputFiles(csv());
      await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
      expect((await inspect(page)).deckWrites).toEqual([]);
    });
    await test.step("When: the user confirms the reviewed import", async () => {
      await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
    });
    await test.step("Then: the new deck's card list opens with the imported count and complete card content", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "contract", exact: true })).toBeVisible();
      await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText("Imported 1 card.");
      await expect(page.getByRole("article")).toHaveCount(1);
      const result = await inspect(page);
      expect(result.cards).toContainEqual(
        expect.objectContaining({
          frontText: "Question, 日本語",
          backText: 'Answer "quoted"\ncontinued �',
          tags: ["one", "two"],
          uniqueKey: "unique-key",
        })
      );
    });
  });
}

for (const example of ["CSV", "Basic", "Math", "Markdown", "Sample deck"]) {
  // @case PLAYWRIGHT-DECK-IMPORT-04 deck-import 16 interaction normal
  // @title Require confirmation before saving an example
  // @case PLAYWRIGHT-DECK-IMPORT-06 deck-import 18 interaction normal
  // @title Treat repeated selections as separate decks
  test(`PLAYWRIGHT-DECK-IMPORT-04 PLAYWRIGHT-DECK-IMPORT-06 previews and repeatedly imports ${example} as separate decks`, async ({
    page,
  }) => {
    await test.step("Given: the selected source has not been imported", async () => {
      await launch(page, "import");
    });
    for (let attempt = 0; attempt < 2; attempt++) {
      await test.step(`When: the source is selected for import ${attempt + 1}`, async () => {
        if (attempt > 0) {
          await page.getByRole("button", { name: "tango", exact: true }).click();
          await page.getByRole("button", { name: "Add", exact: true }).click();
          await page.getByRole("menuitem", { name: "Import decks", exact: true }).click();
        }
        if (example === "CSV") await page.getByLabel("Upload a csv file").setInputFiles(csv());
        else {
          await page.getByRole("button", { name: example, exact: true }).click();
          await page.getByRole("button", { name: "Try this example", exact: true }).click();
        }
      });
      await test.step("Then: the complete preview is available before any new save", async () => {
        await expect(page.getByRole("heading", { name: "Review import", exact: true })).toBeVisible();
        await expect(page.getByText(/Unique key:/).first()).toBeVisible();
      });
      await test.step("When: the preview is explicitly confirmed", async () => {
        await page.getByRole("button", { name: /^Add \d+ cards?$/ }).click();
      });
      await test.step("Then: the new deck is added without replacing earlier imports and its card list opens", async () => {
        await expect(page).toHaveURL(/\/deck\/[^/]+$/);
        const result = await inspect(page);
        expect(result.decks).toHaveLength(3 + attempt);
        expect(new Set(result.decks.map(({ id }) => id)).size).toBe(result.decks.length);
        await expect(page).toHaveURL(`/deck/${result.deckWrites.at(-1)!.args[1].id}`);
      });
    }
    await test.step("When: the browser goes back from the second import", async () => {
      await page.goBack();
    });
    await test.step("Then: the deck list opens instead of an emptied import page", async () => {
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("heading", { level: 1, name: "Decks", exact: true })).toBeVisible();
    });
  });
}

for (const invalid of [false, true]) {
  // @case PLAYWRIGHT-DECK-IMPORT-02 deck-import 14 interaction normal
  // @title Keep the import screen unchanged when cancelling file selection
  test(`PLAYWRIGHT-DECK-IMPORT-02 cancelling the file picker keeps ${invalid ? "diagnostics" : "the screen ready after choosing again"}`, async ({
    page,
  }) => {
    const upload = page.getByLabel("Upload a csv file");
    await test.step("Given: a rejected CSV shows its error, or Choose file or example has left a valid preview", async () => {
      await launch(page, "import");
      await upload.setInputFiles(
        invalid
          ? { name: "contract.csv", mimeType: "text/csv", buffer: Buffer.from([0x82, 0xa0]) }
          : csv("front,back,,key\n")
      );
      if (invalid) await expect(page.getByRole("alert")).toBeVisible();
      else {
        await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Choose file or example", exact: true }).click();
        await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toHaveCount(0);
      }
      await upload.click({ trial: true });
    });
    const before = await page.locator("main").innerText();
    await test.step("When: the native file selection is cancelled", async () => {
      await upload.dispatchEvent("cancel");
    });
    await test.step("Then: the screen is unchanged, a file can still be chosen, and nothing is saved", async () => {
      await expect(page.locator("main")).toHaveText(before, { useInnerText: true });
      await upload.click({ trial: true });
      await expect(page.getByRole("button", { name: /^Add \d+ cards?$/ })).toHaveCount(0);
      expect((await inspect(page)).deckWrites).toEqual([]);
    });
  });
}

for (const reading of [false, true]) {
  // @case PLAYWRIGHT-DECK-IMPORT-07 deck-import 19 interaction both
  // @title Invalidate a selection when the account changes
  test(`PLAYWRIGHT-DECK-IMPORT-07 account changes discard the old selection while reading=${reading}`, async ({
    page,
  }) => {
    await test.step("Given: a linked account selects an example or a delayed CSV read", async () => {
      await launch(page, "import", { account: "linked" });
      if (reading) {
        await callScenario(page, "decks", "prepareDelayedRead");
        await page.getByLabel("Upload a csv file").setInputFiles(csv());
      } else {
        await page.getByRole("button", { name: "Basic", exact: true }).click();
        await page.getByRole("button", { name: "Try this example", exact: true }).click();
      }
    });
    await test.step("When: another account becomes active and the old read completes", async () => {
      await callScenario(page, "decks", "accountChanged");
      if (reading) await callScenario(page, "decks", "finish");
    });
    await test.step("Then: previous content cannot be confirmed and new selection remains available", async () => {
      await expect(page.getByRole("button", { name: /^Add \d+ cards?$/ })).toHaveCount(0);
      await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
      expect((await inspect(page)).deckWrites).toEqual([]);
    });
  });
}

// @case PLAYWRIGHT-DECK-IMPORT-09 deck-import 21 interaction error
test("PLAYWRIGHT-DECK-IMPORT-09 reports logical record numbers and original column values", async ({ page }) => {
  await test.step("Given: multiline CSV with an empty record, a short record and duplicate whitespace fields", async () => {
    await launch(page, "import");
  });
  await test.step("When: the CSV is parsed", async () => {
    await page
      .getByLabel("Upload a csv file")
      .setInputFiles(
        csv(
          '"front\ncontinued","back"," foo,foo, bar "," key "\n\n"bad ""front""","back"," key "\n" "," "," foo,foo, bar "," key "'
        )
      );
  });
  await test.step("Then: diagnostics retain logical positions and unnormalized input while blocking all saves", async () => {
    await expect(page.getByText("1 valid", { exact: true })).toBeVisible();
    await expect(page.getByText("2 invalid", { exact: true })).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("Row 3");
    await expect(page.getByRole("alert")).toContainText("Row 4");
    const context = await page.getByRole("alert").locator("code").allTextContents();
    expect(context).toContain(JSON.stringify(['bad "front"', "back", " key "]));
    expect(context).toContain(JSON.stringify([" ", " ", " foo,foo, bar ", " key "]));
    await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeDisabled();
    expect((await inspect(page)).deckWrites).toEqual([]);
  });
});

for (const text of ['"unterminated', '"bad"tail,back,,key']) {
  // @case PLAYWRIGHT-DECK-IMPORT-10 deck-import 22 interaction error
  // @title Preserve logical record numbers and values in quoting errors
  test(`PLAYWRIGHT-DECK-IMPORT-10 reports an invalid quote in logical record three for ${JSON.stringify(text)}`, async ({
    page,
  }) => {
    await test.step("Given: a valid multiline record and a blank record precede an invalid quoted record", async () => {
      await launch(page, "import");
    });
    await test.step("When: the CSV is selected", async () => {
      await page.getByLabel("Upload a csv file").setInputFiles(csv(`"front\ncontinued",back,,key\n\n${text}`));
    });
    await test.step("Then: record three is rejected and confirmation stays disabled", async () => {
      await expect(page.getByRole("alert")).toContainText("Row 3");
      await expect(page.getByText("1 invalid", { exact: true })).toBeVisible();
      await expect(page.getByRole("alert").locator("code").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeDisabled();
      expect((await inspect(page)).deckWrites).toEqual([]);
    });
  });
}

// @case PLAYWRIGHT-DECK-IMPORT-11 deck-import 23 interaction error
test("PLAYWRIGHT-DECK-IMPORT-11 treats a whitespace-only file as a whole-file failure", async ({ page }) => {
  await test.step("Given: an import screen with no pending writes", async () => {
    await launch(page, "import");
  });
  await test.step("When: a file containing three spaces is selected", async () => {
    await page.getByLabel("Upload a csv file").setInputFiles(csv("   "));
  });
  await test.step("Then: an empty-file error has no record number or original columns", async () => {
    await expect(page.getByRole("alert")).toContainText("empty");
    await expect(page.getByRole("alert")).not.toContainText("Row");
    await expect(page.getByRole("alert").locator("code")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add 0 cards", exact: true })).toBeDisabled();
    expect((await inspect(page)).deckWrites).toEqual([]);
  });
});

for (const { answer, size, valid } of [
  { answer: "x".repeat(1_100_000), size: "1,100,000 ASCII bytes", valid: false },
  { answer: "あ".repeat(400_000), size: "400,000 three-byte characters", valid: false },
  { answer: "x".repeat(1_000_000), size: "1,000,000 ASCII bytes", valid: true },
]) {
  // @case PLAYWRIGHT-DECK-IMPORT-27 deck-import 39 interaction error
  // @title Reject a row that cannot fit in one Card document before saving
  test(`PLAYWRIGHT-DECK-IMPORT-27 reviews an answer of ${size} by its encoded size`, async ({ page }) => {
    await test.step("Given: a linked account on the import screen with no pending writes", async () => {
      await launch(page, "import", { account: "linked" });
    });
    await test.step("When: a CSV whose only answer has the given encoded size is selected", async () => {
      await page.getByLabel("Upload a csv file").setInputFiles(csv(`front,${answer},,big\n`));
    });
    await test.step("Then: a row over the Firestore document limit is diagnosed and cannot be confirmed", async () => {
      if (valid) {
        await expect(page.getByText("1 valid", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
      } else {
        await expect(page.getByText("1 invalid", { exact: true })).toBeVisible();
        await expect(page.getByRole("alert")).toContainText("Row 1");
        await expect(page.getByRole("alert")).toContainText("This row is too large to save as one card.");
        await expect(page.getByRole("button", { name: "Add 0 cards", exact: true })).toBeDisabled();
      }
      expect((await inspect(page)).deckWrites).toEqual([]);
    });
  });
}

for (const example of [false, true]) {
  // @case PLAYWRIGHT-DECK-IMPORT-12 deck-import 24 interaction error
  // @title Retry the same preview after a failed save
  test(`PLAYWRIGHT-DECK-IMPORT-12 retries a partly saved ${example ? "example" : "CSV"} using the same import identity`, async ({
    page,
  }) => {
    await test.step("Given: valid content whose first card save partially succeeds and rejects", async () => {
      await launch(page, "import", { account: "linked" });
      await callScenario(page, "decks", "preparePartialImportFailure");
      if (example) {
        await page.getByRole("button", { name: "Basic", exact: true }).click();
        await page.getByRole("button", { name: "Try this example", exact: true }).click();
      } else await page.getByLabel("Upload a csv file").setInputFiles(csv());
    });
    await test.step("When: import is confirmed and the first response fails", async () => {
      await page.getByRole("button", { name: /^Add \d+ cards?$/ }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    });
    const before = await inspect(page);
    await test.step("Then: the same preview remains available without success navigation", async () => {
      await expect(page).toHaveURL(/\/import$/);
      await expect(page.getByRole("heading", { name: "Review import", exact: true })).toBeVisible();
    });
    await test.step("When: the user explicitly retries the retained preview", async () => {
      await page.getByRole("button", { name: /^Add \d+ cards?$/ }).click();
    });
    await test.step("Then: the final result reuses the deck, contains each key once and opens its card list", async () => {
      await expect(page).toHaveURL(`/deck/${before.deckWrites[0]!.args[1].id}`);
      const after = await inspect(page);
      expect(after.decks.map(({ id }) => id)).toEqual(before.decks.map(({ id }) => id));
      const cards = after.cards as { deckId: string; uniqueKey: string }[];
      expect(new Set(cards.map(({ deckId, uniqueKey }) => `${deckId}:${uniqueKey}`)).size).toBe(cards.length);
    });
  });
}

// @case PLAYWRIGHT-DECK-IMPORT-15 deck-import 27 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-15 System language changes retain valid unsaved CSV content", async ({ page }) => {
  await test.step("Given: a valid English preview under System language", async () => {
    await launch(page, "import", { language: "system" });
    await page.getByLabel("Upload a csv file").setInputFiles(csv());
    await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
  });
  await test.step("When: the browser language changes to Japanese", async () => {
    await callScenario(page, "decks", "setBrowserLanguage", "ja-JP");
  });
  await test.step("Then: the same selected data remains confirmable without any save", async () => {
    await expect(page.getByRole("button", { name: "1枚のカードを追加", exact: true })).toBeEnabled();
    await expect(page.getByText("Question, 日本語", { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "デッキ名", exact: true })).toHaveValue("contract");
    expect((await inspect(page)).deckWrites).toEqual([]);
  });
});

// @case PLAYWRIGHT-DECK-IMPORT-30 deck-import 42 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-30 The browser confirms closing the tab until a pending import finishes", async ({
  page,
}) => {
  const confirmations: string[] = [];
  await test.step("Given: an accepted import whose save is pending", async () => {
    page.on("dialog", async (dialog) => {
      confirmations.push(dialog.type());
      await dialog.dismiss();
    });
    await launch(page, "import-pending-confirmation");
    await page.getByLabel("Upload a csv file").setInputFiles(csv());
    await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
    await expect(page.getByText("Importing…", { exact: true })).toBeVisible();
  });
  await test.step("When: the tab is closed", () => page.close({ runBeforeUnload: true }));
  await test.step("Then: the browser asks first, and declining keeps the import running", async () => {
    await expect.poll(() => confirmations).toEqual(["beforeunload"]);
    await expect(page.getByText("Importing…", { exact: true })).toBeVisible();
  });
  await test.step("When: the deck list is opened in the app and the tab is closed there", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await page.close({ runBeforeUnload: true });
  });
  await test.step("Then: only closing the tab asks again", async () => {
    await expect.poll(() => confirmations).toEqual(["beforeunload", "beforeunload"]);
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
  });
  await test.step("When: the save finishes and the page is reloaded", async () => {
    await callScenario(page, "decks", "finish");
    await expect(page.getByRole("article", { name: "contract", exact: true })).toContainText("1 card");
    await page.reload();
  });
  await test.step("Then: the page reloads without asking", async () => {
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    expect(confirmations).toHaveLength(2);
  });
});

// @case PLAYWRIGHT-DECK-IMPORT-32 deck-import 44 interaction normal
test("PLAYWRIGHT-DECK-IMPORT-32 An import that finishes after leaving is announced there and not again later", async ({
  page,
}) => {
  const notifications = page.getByRole("status", { name: "Toast notifications" });
  await test.step("Given: the import screen was left while an accepted CSV import was being saved", async () => {
    await launch(page, "import-pending-confirmation");
    await page.getByLabel("Upload a csv file").setInputFiles(csv());
    await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Decks", exact: true })).toBeVisible();
    await expect(notifications).toBeEmpty();
  });
  await test.step("When: the save succeeds", async () => {
    await callScenario(page, "decks", "finish");
  });
  await test.step("Then: the deck list stays open and announces the imported card", async () => {
    await expect(notifications).toContainText("Imported 1 card.");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("article", { name: "contract", exact: true })).toContainText("1 card");
  });
  await test.step("When: the notification is dismissed and import is opened again", async () => {
    await page.getByRole("button", { name: "Dismiss notification", exact: true }).click();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Import decks", exact: true }).click();
  });
  await test.step("Then: a new file can be selected and the earlier success is not announced again", async () => {
    await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
    await expect(notifications).toBeEmpty();
  });
});

for (const source of ["CSV", "Basic"]) {
  // @case PLAYWRIGHT-DECK-IMPORT-17 deck-import 29 interaction normal
  test(`PLAYWRIGHT-DECK-IMPORT-17 a pending ${source} import stays locked across departure and reentry without stale navigation`, async ({
    page,
  }) => {
    await test.step("Given: a valid CSV and a delayed save", async () => {
      await launch(page, "import-pending-confirmation");
      if (source === "CSV") await page.getByLabel("Upload a csv file").setInputFiles(csv());
      else {
        await page.getByRole("button", { name: "Basic", exact: true }).click();
        await page.getByRole("button", { name: "Try this example", exact: true }).click();
      }
    });
    await test.step("When: import is confirmed and the user leaves and reopens import", async () => {
      await page.getByRole("button", { name: source === "CSV" ? "Add 1 card" : "Add 3 cards", exact: true }).click();
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await page.getByRole("button", { name: "Add", exact: true }).click();
      await page.getByRole("menuitem", { name: "Import decks", exact: true }).click();
    });
    await test.step("Then: selection remains locked while the accepted operation is pending", async () => {
      await expect(page.getByRole("button", { name: "Choose file or example", exact: true })).toBeDisabled();
    });
    await test.step("When: the original save response succeeds", async () => {
      await callScenario(page, "decks", "finish");
    });
    await test.step("Then: the current import visit remains open and becomes usable", async () => {
      await expect(page).toHaveURL(/\/import$/);
      await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
      await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText(
        source === "CSV" ? "Imported 1 card." : "Imported 3 cards."
      );
    });
  });
}

for (const language of ["en", "ja"])
  for (const dark of [false, true])
    for (const width of [375, 1280]) {
      // @case PLAYWRIGHT-DECK-LIST-31 deck-list 33 interaction normal
      // @title Keep all study groups usable across viewports
      // @case PLAYWRIGHT-DECK-LIST-32 deck-list 34 render normal
      // @title Sort by study state and review deadline
      test(`PLAYWRIGHT-DECK-LIST-31 PLAYWRIGHT-DECK-LIST-32 groups every deck once with stable order at ${width}px ${language} dark=${dark}`, async ({
        page,
      }) => {
        await test.step("Given: active, due, new, empty, filtered and future decks with distinct sorting keys", async () => {
          await page.setViewportSize({ width, height: 812 });
          await launch(page, "matrix", { language, dark: String(dark) });
        });
        await test.step("When: the user inspects the list sections and their primary actions", async () => {
          await expect(page.getByRole("article")).toHaveCount(9);
        });
        await test.step("Then: active decks come first, due decks precede new decks, and names identify each deck once", async () => {
          await expect
            .poll(() =>
              page.getByRole("article").evaluateAll((rows) => rows.map((row) => row.getAttribute("aria-label")))
            )
            .toEqual([
              "Active recent",
              "Active older",
              "Active unknown",
              "Review first",
              "Review later",
              "New only",
              "Empty",
              "Filtered",
              "Future",
            ]);
          for (const name of ["Active recent", "Active older", "Active unknown"]) {
            const row = page.getByRole("article", { name, exact: true });
            await expect(
              row.getByRole("button", {
                name: language === "en" ? `Continue ${name}` : `${name}の学習を続ける`,
                exact: true,
              })
            ).toBeVisible();
            await expect(row).not.toContainText("ago");
          }
          expect(await page.locator("html").evaluate((element) => element.scrollWidth <= innerWidth)).toBe(true);
          expect((await inspect(page)).requests).toEqual([]);
        });
        await test.step("When: a deck name is activated", async () => {
          await page.getByRole("article", { name: "Review first", exact: true }).getByRole("button").first().click();
        });
        await test.step("Then: only that deck's card list opens", async () => {
          await expect(page.getByRole("heading", { level: 1, name: "Review first", exact: true })).toBeVisible();
        });
      });
    }

// @case PLAYWRIGHT-DECK-LIST-28 deck-list 30 interaction normal
test("PLAYWRIGHT-DECK-LIST-28 totals include active decks exactly once and ignore maximum and shuffle", async ({
  page,
}) => {
  await test.step("Given: all study states and a maximum of one card with shuffle enabled", async () => {
    await launch(page, "matrix");
  });
  await test.step("When: the count explanation is opened", async () => {
    await page.getByText("About counts", { exact: true }).click();
  });
  await test.step("Then: all loaded deck counts share the same saved-filter scope", async () => {
    await expect(page.getByText("2 due · 4 new", { exact: true })).toBeVisible();
    await expect(page.getByText("Counts use data currently held on this device and saved filters.")).toBeVisible();
    await expect(
      page
        .getByText(/maximum|shuffle/i)
        .filter({ hasText: /counts|limit|shuffle/i })
        .last()
    ).toBeVisible();
    expect((await inspect(page)).requests).toEqual([]);
  });
});

// @case PLAYWRIGHT-DECK-LIST-29 deck-list 31 interaction normal
// @title Recompute counts and order when reviews become due
test("PLAYWRIGHT-DECK-LIST-29 deadline arrival changes the eligible section and preserves study content", async ({
  page,
}) => {
  await test.step("Given: a future deck whose deadline follows all currently due cards", async () => {
    await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
    await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
    await launch(page, "matrix");
  });
  const before = await inspect(page);
  await test.step("When: the deadline arrives with the list open", async () => {
    await page.clock.runFor(1000);
  });
  await test.step("Then: the deck joins the due section and totals change without persistence", async () => {
    await expect
      .poll(() => page.getByRole("article").evaluateAll((rows) => rows.map((row) => row.getAttribute("aria-label"))))
      .toEqual([
        "Active recent",
        "Active older",
        "Active unknown",
        "Review first",
        "Review later",
        "Future",
        "New only",
        "Empty",
        "Filtered",
      ]);
    await expect(page.getByText("3 due · 4 new", { exact: true })).toBeVisible();
    expect(await inspect(page)).toEqual(before);
  });
});

for (const unreadable of [false, true]) {
  // @case PLAYWRIGHT-DECK-LIST-47 deck-list 49 interaction normal
  // @case PLAYWRIGHT-DECK-LIST-48 deck-list 50 interaction error
  test(`${unreadable ? "PLAYWRIGHT-DECK-LIST-48" : "PLAYWRIGHT-DECK-LIST-47"} resumes the available session despite ${unreadable ? "unreadable history" : "an ended session with a future client clock"}`, async ({
    page,
  }) => {
    await test.step("Given: an available session and an irrelevant prior session result", async () => {
      await launch(page, "continue-success");
      await callScenario(page, "decks", "receivePreviousSession", unreadable);
    });
    await test.step("When: Continue is selected and its response succeeds", async () => {
      await page.getByRole("button", { name: "Continue Japanese verbs", exact: true }).click();
      await callScenario(page, "decks", "finish");
    });
    await test.step("Then: the original card and position resume without a new study", async () => {
      await expect(page.getByRole("button", { name: "Hello", exact: true })).toBeVisible();
      await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("0");
      expect((await inspect(page)).requests.some(({ name }) => name === "startStudy")).toBe(false);
    });
  });
}

// @case PLAYWRIGHT-DECK-LIST-45 deck-list 47 interaction normal
test("PLAYWRIGHT-DECK-LIST-45 automatic sample creation survives returning to the list without duplication", async ({
  page,
}) => {
  await test.step("Given: an empty account with automatic sample creation enabled", async () => {
    await launch(page, "sample-success");
  });
  await test.step("When: sample generation completes and the user returns from settings", async () => {
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.getByRole("button", { name: "Open settings", exact: true }).click();
    await page.getByRole("button", { name: "tango", exact: true }).click();
  });
  await test.step("Then: one sample deck and its complete CSV remain available", async () => {
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.getByRole("button", { name: /Open actions for/ }).click();
    await page.getByRole("menuitem", { name: /Download/ }).click();
    const result = await inspect(page);
    expect(result.decks).toHaveLength(1);
    expect(result.cards.length).toBeGreaterThan(1);
    expect(result.requests.filter(({ name }) => name === "createDeck")).toHaveLength(1);
    expect(result.requests.filter(({ name }) => name === "downloadTextFile")).toHaveLength(1);
  });
});

for (const width of [375, 1280])
  for (const close of ["Escape", "Close menu", "background"]) {
    if (width === 1280 && close !== "Escape") continue;
    // @case PLAYWRIGHT-DECK-LIST-30 deck-list 32 interaction normal
    // @title Close the add menu and restore focus
    test(`PLAYWRIGHT-DECK-LIST-30 Add dismisses through ${close} and restores focus at ${width}px`, async ({
      page,
    }) => {
      await test.step("Given: the populated deck list at the selected viewport", async () => {
        await page.setViewportSize({ width, height: 812 });
        await launch(page, "list");
      });
      const before = await inspect(page);
      await test.step("When: Add opens and keyboard navigation moves between actions", async () => {
        await page.getByRole("button", { name: "Add", exact: true }).press("Enter");
        await expect(page.getByRole("menuitem", { name: "Create deck", exact: true })).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await expect(page.getByRole("menuitem", { name: "Import decks", exact: true })).toBeFocused();
        if (close === "Escape") await page.keyboard.press("Escape");
        else if (close === "Close menu") await page.getByRole("menuitem", { name: "Close menu", exact: true }).click();
        else await page.getByRole("button", { name: "Close menu", exact: true }).click({ position: { x: 8, y: 8 } });
      });
      await test.step("Then: dismissal restores Add without running any action", async () => {
        await expect(page.getByRole("menu")).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Add", exact: true })).toBeFocused();
        expect(await inspect(page)).toEqual(before);
      });
      await test.step("When: Add and a deck menu are opened in succession", async () => {
        await page.getByRole("button", { name: "Add", exact: true }).click();
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: "Open actions for Japanese verbs", exact: true }).click();
      });
      await test.step("Then: only the current menu remains open", async () => {
        await expect(page.getByRole("menu")).toHaveCount(1);
        await expect(page.getByRole("menuitem", { name: "Create deck", exact: true })).toHaveCount(0);
      });
    });
  }

// @case PLAYWRIGHT-DECK-LIST-37 deck-list 39 interaction normal
test("PLAYWRIGHT-DECK-LIST-37 multiple decks resume their independent existing card order and position", async ({
  page,
}) => {
  await test.step("Given: two independently resumable decks", async () => {
    await launch(page, "continue-success");
  });
  const before = await inspect(page);
  for (const [name, prompt, index] of [
    ["Japanese verbs", "Hello", "0"],
    ["Other deck", "Other second prompt", "1"],
  ] as const) {
    await test.step("When: Continue selects the corresponding saved deck", async () => {
      await page.getByRole("button", { name: `Continue ${name}`, exact: true }).click();
      await callScenario(page, "decks", "finish");
    });
    await test.step("Then: its original position resumes without replacing either study", async () => {
      await expect(page.getByRole("button", { name: prompt, exact: true })).toBeVisible();
      await expect(page.getByRole("slider", { name: "Study progress", exact: true })).toHaveValue(index);
      expect((await inspect(page)).sessions).toEqual(before.sessions);
    });
    await test.step("When: the user returns to the deck list", async () => {
      await page.getByRole("button", { name: "Back to deck list", exact: true }).click();
    });
    await test.step("Then: both independent Continue actions are available", async () => {
      await expect(page.getByRole("button", { name: "Continue Japanese verbs", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Continue Other deck", exact: true })).toBeVisible();
    });
  }
});

// @case PLAYWRIGHT-DECK-LIST-41 deck-list 43 interaction normal
test("PLAYWRIGHT-DECK-LIST-41 deleting a deck closes confirmation and ends that deck's visible availability", async ({
  page,
}) => {
  await test.step("Given: a deck with cards and an active study alongside another deck", async () => {
    await launch(page, "active");
  });
  await test.step("When: the selected deck deletion is confirmed", async () => {
    await page.getByRole("button", { name: "Open actions for Japanese verbs", exact: true }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
  });
  await test.step("Then: success removes that deck and its available resume operation while another deck remains", async () => {
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText("Deleted deck");
    await expect(page.getByRole("article", { name: "Japanese verbs", exact: true })).toHaveCount(0);
    await expect(page.getByRole("article", { name: "Other deck", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue Japanese verbs", exact: true })).toHaveCount(0);
  });
});

// @case PLAYWRIGHT-DECK-LIST-42 deck-list 44 interaction error
test("PLAYWRIGHT-DECK-LIST-42 a rejected deletion can be reopened and retried for the same deck", async ({ page }) => {
  await test.step("Given: the first delete is rejected and the next explicit request can succeed", async () => {
    await launch(page, "active");
    await callScenario(page, "decks", "prepareDeleteRetry");
  });
  const remove = async () => {
    await page.getByRole("button", { name: "Open actions for Japanese verbs", exact: true }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete deck", exact: true }).click();
  };
  await test.step("When: deletion is first confirmed", remove);
  await test.step("Then: failure leaves the deck available and closes the rejected dialog", async () => {
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Continue Japanese verbs", exact: true })).toBeEnabled();
  });
  await test.step("When: the user opens a new delete dialog and confirms again", remove);
  await test.step("Then: successful retry removes the same deck while preserving the other deck", async () => {
    await expect(page.getByRole("article", { name: "Japanese verbs", exact: true })).toHaveCount(0);
    await expect(page.getByRole("article", { name: "Other deck", exact: true })).toBeVisible();
    await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText("Deleted deck");
  });
});

for (const [kind, guidance] of [
  ["authentication", "アカウントへのインポートには認証済みユーザーが必要です。"],
  ["permission", "このデータをインポートする権限がありません。"],
  ["network", "接続できませんでした。接続を確認して再試行してください。"],
  ["storage", "データを保存できませんでした。ストレージの空き容量を確保して再試行してください。"],
  ["storage-write", "データを保存できませんでした。ストレージの空き容量を確保して再試行してください。"],
  ["unknown", "インポートに失敗しました。インポートを完了できませんでした。"],
] as const) {
  // @case PLAYWRIGHT-DECK-IMPORT-16 deck-import 28 interaction error
  // @title Preserve retry data and notification deadlines during language changes
  test(`PLAYWRIGHT-DECK-IMPORT-16 System language updates safe ${kind} failure without extending its toast`, async ({
    page,
  }) => {
    await test.step("Given: a confirmed preview whose save fails for the selected cause", async () => {
      await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
      await launch(page, "import", { account: "linked", language: "system" });
      await callScenario(page, "decks", "prepareImportFailure", kind);
      await page.getByLabel("Upload a csv file").setInputFiles(csv());
      await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    });
    await test.step("When: half the notification duration passes and browser language becomes Japanese", async () => {
      await page.clock.runFor(2000);
      await callScenario(page, "decks", "setBrowserLanguage", "ja-JP");
    });
    await test.step("Then: cause-specific guidance and retry input are translated safely without resetting the timer", async () => {
      await expect(page.getByRole("alert")).toContainText(guidance);
      await expect(page.getByRole("alert")).not.toContainText("private diagnostic");
      await expect(page.getByRole("button", { name: "1枚のカードを追加", exact: true })).toBeEnabled();
      await expect(page.getByText("Question, 日本語", { exact: true })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "ja");
      await page.clock.runFor(2000);
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
    await test.step("When: the unchanged preview is explicitly retried", async () => {
      await page.getByRole("button", { name: "1枚のカードを追加", exact: true }).click();
    });
    await test.step("Then: the original content is imported successfully", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "contract", exact: true })).toBeVisible();
      await expect(page.getByRole("article")).toHaveCount(1);
    });
  });
}

for (const width of [375, 1280])
  for (const dark of [false, true]) {
    test(`PLAYWRIGHT-DECK-IMPORT-01 native upload retains keyboard focus and unsaved preview at ${width}px dark=${dark}`, async ({
      page,
    }) => {
      await test.step("Given: the import screen at the selected size and theme", async () => {
        await page.setViewportSize({ width, height: 812 });
        await launch(page, "import", { dark: String(dark) });
      });
      const upload = page.getByLabel("Upload a csv file");
      const area = page.locator("label").filter({ has: upload });
      await test.step("When: keyboard focus moves between upload and the next control", async () => {
        await upload.focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
      });
      await test.step("Then: upload has a visible focus outline that clears when focus moves away", async () => {
        await expect(upload).toBeFocused();
        await expect(area).toHaveCSS("outline-style", "solid");
        await page.keyboard.press("Tab");
        await expect(area).toHaveCSS("outline-style", "none");
      });
      await test.step("When: valid content is selected", async () => {
        await upload.setInputFiles(csv());
      });
      await test.step("Then: both card sides and a confirmable preview are available before saving", async () => {
        await expect(page.getByText("Question, 日本語", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Add 1 card", exact: true })).toBeEnabled();
        expect((await inspect(page)).deckWrites).toEqual([]);
      });
    });
  }

for (const variant of ["import-all-diagnostics", "import-unknown-diagnostic"]) {
  test(`PLAYWRIGHT-DECK-IMPORT-14 System language retains original diagnostic context for ${variant}`, async ({
    page,
  }) => {
    await test.step("Given: cached diagnostics and original user input under System language", async () => {
      await launch(page, variant, { language: "system" });
      await expect(page.getByRole("alert")).toBeVisible();
    });
    const context = await page.getByRole("alert").locator("code").allTextContents();
    await test.step("When: browser language switches to Japanese", async () => {
      await callScenario(page, "decks", "setBrowserLanguage", "ja-JP");
    });
    await test.step("Then: safe translated diagnostics preserve the same context and invalid status", async () => {
      await expect(page.locator("html")).toHaveAttribute("lang", "ja");
      await expect(page.getByRole("alert")).not.toContainText("private diagnostic");
      await expect(page.getByRole("alert").locator("code")).toHaveText(context);
      await expect(page.getByRole("button", { name: "0枚のカードを追加", exact: true })).toBeDisabled();
      expect((await inspect(page)).deckWrites).toEqual([]);
    });
  });
}

// @case PLAYWRIGHT-DECK-IMPORT-08 deck-import 20 interaction error
// @title Reject invalid UTF-8 and recheck a corrected file of the same name
test("PLAYWRIGHT-DECK-IMPORT-08 invalid UTF-8 explains recovery in Japanese without retaining an earlier preview", async ({
  page,
}) => {
  await test.step("Given: a Japanese import screen with an earlier valid file", async () => {
    await launch(page, "import", { language: "ja" });
    await page.getByLabel("CSVファイルをアップロード").setInputFiles(csv());
    await expect(page.getByRole("button", { name: "1枚のカードを追加", exact: true })).toBeEnabled();
  });
  await test.step("When: that file is replaced by invalid UTF-8", async () => {
    await page.getByRole("button", { name: "ファイル・例を選び直す", exact: true }).click();
    await page
      .getByLabel("CSVファイルをアップロード")
      .setInputFiles({ name: "invalid.csv", mimeType: "text/csv", buffer: Buffer.from([0x82, 0xa0]) });
  });
  await test.step("Then: UTF-8 guidance replaces the old content and confirmation", async () => {
    await expect(page.getByRole("alert")).toContainText("UTF-8");
    await expect(page.getByRole("button", { name: "1枚のカードを追加", exact: true })).toHaveCount(0);
    expect((await inspect(page)).deckWrites).toEqual([]);
  });
});

for (const outcome of ["success", "failure"]) {
  test(`PLAYWRIGHT-DECK-IMPORT-07 an account round trip discards an old ${outcome} read without replacing a newer selection`, async ({
    page,
  }) => {
    await test.step("Given: account A has a pending CSV read", async () => {
      await launch(page, "import", { account: "linked" });
      await callScenario(page, "decks", "prepareDelayedRead");
      await page.getByLabel("Upload a csv file").setInputFiles(csv("Old front,Old back,,old-key\n", "old.csv"));
      await expect(page.getByLabel("Upload a csv file")).toBeDisabled();
    });
    await test.step("When: the account changes to B and back to A before the old read settles", async () => {
      await callScenario(page, "decks", "switchAccountsBack");
    });
    await test.step("Then: the obsolete read no longer locks selection or permits confirmation", async () => {
      await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
      await expect(page.getByRole("button", { name: /^Add \d+ cards?$/ })).toHaveCount(0);
    });
    await test.step("When: a newer CSV is selected before the old response succeeds or fails", async () => {
      await page.getByLabel("Upload a csv file").setInputFiles(csv("New front,New back,,new-key\n", "new.csv"));
      await expect(page.getByText("New front", { exact: true })).toBeVisible();
      await callScenario(page, "decks", outcome === "success" ? "finish" : "reject");
    });
    await test.step("Then: the newer preview survives and only its content can be imported", async () => {
      await expect(page.getByText("Old front", { exact: true })).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue("new");
      await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "new", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await expect(page.getByRole("article", { name: "new", exact: true })).toBeVisible();
      await expect(page.getByRole("article", { name: "old", exact: true })).toHaveCount(0);
    });
  });
}

for (const operation of ["Deck", "Card"]) {
  test(`PLAYWRIGHT-DECK-IMPORT-07 clears the previous account's preview after a pending ${operation} write fails`, async ({
    page,
  }) => {
    await test.step("Given: account A is importing a CSV while its Deck or Card write is pending", async () => {
      await launch(page, "import", { account: "linked" });
      await callScenario(page, "decks", "prepareDelayedImportFailure", operation);
      await page
        .getByLabel("Upload a csv file")
        .setInputFiles(csv("Account A secret,Private answer,,a-secret\n", "account-a-secret.csv"));
      await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
      await expect(page.getByRole("button", { name: "Choose file or example", exact: true })).toBeDisabled();
    });
    await test.step("When: account B becomes active before the old write rejects", async () => {
      await callScenario(page, "decks", "accountChanged");
      await callScenario(page, "decks", "reject");
    });
    await test.step("Then: the previous preview disappears and the new account can choose a source without a stale notification", async () => {
      await expect(page.getByLabel("Upload a csv file")).toBeEnabled();
      await expect(page.getByText("account-a-secret.csv", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Account A secret", { exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Add \d+ cards?$/ })).toHaveCount(0);
      await expect(page.getByRole("alert")).toHaveCount(0);
      await expect(page).toHaveURL(/\/import$/);
    });
    await test.step("When: account B selects and confirms its own CSV", async () => {
      await page
        .getByLabel("Upload a csv file")
        .setInputFiles(csv("Account B front,Account B back,,b-key\n", "account-b.csv"));
      await expect(page.getByText("Account B front", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Add 1 card", exact: true }).click();
    });
    await test.step("Then: the completed Deck contains account B's selected content", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "account-b", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "View Account B front", exact: true })).toBeVisible();
      await expect(page.getByText("Account A secret", { exact: true })).toHaveCount(0);
    });
  });
}
