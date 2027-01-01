import { callScenario, expect, open, readEvents, test } from "./fixtures";
import type { Page } from "@playwright/test";

const launch = (page: Page, variant: string) => open(page, "card-forms", variant, { account: "linked" });
const command = (page: Page, name: string, value?: unknown) => callScenario(page, "card-forms", name, value);
const fill = async (page: Page, front: string, back: string) => {
  await page.getByRole("tab", { name: "Front", exact: true }).click();
  await page.getByRole("textbox", { name: "Front text", exact: true }).fill(front);
  await page.getByRole("tab", { name: "Back", exact: true }).click();
  await page.getByRole("textbox", { name: "Back text", exact: true }).fill(back);
};

for (const destination of ["/", "/card/form-candidate/edit"]) {
  // @case PLAYWRIGHT-CARD-EDIT-10 card-edit 31 interaction normal
  // @title Keep the current route when a save completes after navigation
  test(`PLAYWRIGHT-CARD-EDIT-10 an old edit announces completion without leaving ${destination}`, async ({ page }) => {
    await test.step("Given: a linked account is saving an edited card with a delayed response", async () => {
      await page.clock.install({ time: Date.UTC(2026, 6, 1, 12) });
      await page.clock.pauseAt(Date.UTC(2026, 6, 1, 12));
      await launch(page, "edit-pending");
      await fill(page, "Changed front", "Changed back");
      await page.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(page.getByRole("button", { name: "Saving…", exact: true })).toBeDisabled();
    });
    await test.step("When: the user leaves and the original save succeeds", async () => {
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await page.getByRole("button", { name: "Leave page", exact: true }).click();
      if (destination !== "/") {
        await page.getByRole("button", { name: "Open cards in Japanese verbs", exact: true }).click();
        await page.getByRole("button", { name: "Open actions for Candidate", exact: true }).click();
        await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
        await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeEnabled();
      }
      await command(page, "finish");
    });
    await test.step("Then: the current destination stays open and the saved-card notification appears", async () => {
      await expect(page).toHaveURL(new RegExp(`${destination.replaceAll("/", "\\/")}$`));
      await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText(
        "Updated card “Changed front”."
      );
    });
  });
}

// @case PLAYWRIGHT-CARD-EDIT-66 card-edit 117 interaction error
test("PLAYWRIGHT-CARD-EDIT-66 leaving during a save is explained until the save fails", async ({ page }) => {
  await test.step("Given: a linked account is saving an edited card with a delayed response", async () => {
    await launch(page, "edit-pending");
    await page.getByRole("textbox", { name: "Front text", exact: true }).fill("Changed front");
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
  await test.step("When: the save fails while the confirmation is open", async () => {
    await command(page, "fail");
  });
  await test.step("Then: the confirmation warns that the unsaved changes will be lost", async () => {
    await expect(
      page.getByRole("alertdialog", { name: "Discard unsaved changes?", exact: true })
    ).toHaveAccessibleDescription("Your changes will be lost if you leave this page.");
  });
  await test.step("When: the user keeps editing", async () => {
    await page.getByRole("button", { name: "Keep editing", exact: true }).click();
  });
  await test.step("Then: the changed front remains and can be saved again", async () => {
    await expect(page.getByRole("textbox", { name: "Front text", exact: true })).toHaveValue("Changed front");
    await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeEnabled();
  });
});

// @case PLAYWRIGHT-CARD-EDIT-12 card-edit 33 interaction normal
test("PLAYWRIGHT-CARD-EDIT-12 a removed deck discards the old save notification and releases later work", async ({
  page,
}) => {
  await test.step("Given: an edited card is saving while the user has left its editor", async () => {
    await launch(page, "edit-pending");
    await fill(page, "Changed front", "Changed back");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: "Leave page", exact: true }).click();
  });
  await test.step("When: the owning deck disappears before the old save response succeeds", async () => {
    await command(page, "removeDeck");
    await command(page, "finish");
  });
  await test.step("Then: the current screen remains usable without stale update feedback", async () => {
    await expect(page.getByRole("heading", { name: "No decks yet", exact: true })).toBeVisible();
    await expect(page.getByRole("status", { name: "Toast notifications" })).not.toContainText("Updated card");
    await expect(page.getByRole("button", { name: "Add", exact: true })).toBeEnabled();
    await expect(page).toHaveURL(/\/$/);
  });
});

for (const change of ["dismiss", "replace"]) {
  // @case PLAYWRIGHT-CARD-EDIT-14 card-edit 35 interaction normal
  // @title Preserve the unsaved changes dialog across notifications
  test(`PLAYWRIGHT-CARD-EDIT-14 keeps the leave dialog interactive when a notification ${change}`, async ({ page }) => {
    await test.step("Given: a dirty editor and a background notification", async () => {
      await launch(page, "edit");
      await page.getByRole("textbox", { name: "Front text", exact: true }).fill("Unsaved front");
      await command(page, "notification", "replace");
    });
    await test.step("When: navigation opens its confirmation and the notification changes", async () => {
      await page.getByRole("button", { name: "tango", exact: true }).click();
      await page.getByRole("button", { name: "Keep editing", exact: true }).focus();
      await command(page, "notification", change);
    });
    await test.step("Then: Keep editing stays focused and can retain the draft", async () => {
      const keep = page.getByRole("button", { name: "Keep editing", exact: true });
      await expect(keep).toBeFocused();
      await keep.click({ trial: true });
      await keep.press("Enter");
      await expect(page.getByRole("textbox", { name: "Front text", exact: true })).toHaveValue("Unsaved front");
    });
  });
}

// @case PLAYWRIGHT-CARD-EDIT-15 card-edit 36 interaction normal
test("PLAYWRIGHT-CARD-EDIT-15 saving an edited card prevents repeated submission and conflicting actions", async ({
  page,
}) => {
  await test.step("Given: a valid changed card with a delayed save", async () => {
    await launch(page, "edit-pending");
    await page.getByRole("textbox", { name: "Front text", exact: true }).fill("Changed front");
  });
  await test.step("When: save is requested twice before the response arrives", async () => {
    const save = page.getByRole("button", { name: "Save changes", exact: true });
    await save.click();
    await page.getByRole("button", { name: "Saving…", exact: true }).dispatchEvent("click");
  });
  await test.step("Then: input, cancellation and return stay disabled with one accepted write", async () => {
    await expect(page.getByRole("textbox", { name: "Front text", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Back to cards", exact: true })).toBeDisabled();
    expect((await readEvents(page)).filter(({ name }) => name === "editCard")).toHaveLength(1);
  });
  await test.step("When: the save response succeeds", async () => {
    await command(page, "finish");
  });
  await test.step("Then: the edited card appears once in its deck", async () => {
    await expect(page.getByRole("button", { name: "View Changed front", exact: true })).toHaveCount(1);
  });
});

// @case PLAYWRIGHT-CARD-EDIT-09 card-edit 30 interaction normal
test("PLAYWRIGHT-CARD-EDIT-09 saves both sides and tags while preserving unrelated cards", async ({ page }) => {
  await test.step("Given: a card with custom tags and another card in the same deck", async () => {
    await launch(page, "edit-contract");
  });
  const before = await callScenario<{ cards: { id: string; frontText: string }[] }>(page, "card-forms", "readData");
  await test.step("When: both sides are edited and saved", async () => {
    await fill(page, "Edited front", "Edited back");
    await page.getByRole("button", { name: "Edit tags", exact: true }).click();
    await page.getByRole("dialog").getByText("raw", { exact: true }).click();
    await page.getByRole("button", { name: "Close tag editor", exact: true }).click();
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
  });
  await test.step("Then: success returns to the deck and leaves other cards unchanged", async () => {
    await expect(page.getByRole("status", { name: "Toast notifications" })).toContainText(
      "Updated card “Edited front”."
    );
    await expect(page.getByRole("button", { name: "View Edited front", exact: true })).toBeVisible();
    const after = await callScenario<{ cards: unknown[] }>(page, "card-forms", "readData");
    expect(after.cards).toContainEqual(before.cards.find(({ id }) => id === "form-candidate"));
    const original = before.cards.find(({ id }) => id === "form-card") as { fsrs?: unknown; deckId?: string };
    expect(after.cards).toContainEqual(
      expect.objectContaining({
        id: "form-card",
        fsrs: original.fsrs,
        deckId: original.deckId,
        tags: ["language", "custom", "raw"],
      })
    );
  });
  await test.step("When: the updated card is opened for editing again", async () => {
    await page.getByRole("button", { name: "Open actions for Edited front", exact: true }).click();
    await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  });
  await test.step("Then: both persisted sides and the original custom tags are restored", async () => {
    await expect(page.getByRole("textbox", { name: "Front text", exact: true })).toHaveValue("Edited front");
    await page.getByRole("tab", { name: "Back", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Back text", exact: true })).toHaveValue("Edited back");
    await expect(page.getByRole("button", { name: "Edit tags", exact: true })).toHaveAccessibleDescription(
      /language.*custom/
    );
  });
});

// @document integration/playwright/card-create Card Create Playwright Integration | Check new card drafts, validation, tag selection and save outcomes. [AGENTS](./AGENTS.md)
// @case PLAYWRIGHT-CARD-CREATE-11 card-create 16 interaction error
test("PLAYWRIGHT-CARD-CREATE-11 a rejected background creation announces failure on the current screen", async ({
  page,
}) => {
  await test.step("Given: a valid card creation is waiting for persistence", async () => {
    await launch(page, "create-pending");
    await fill(page, "Rejected front", "Rejected back");
    await page.getByRole("button", { name: "Create card", exact: true }).click();
  });
  await test.step("When: the user leaves and the original request is rejected", async () => {
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: "Discard changes", exact: true }).click();
    await command(page, "fail");
  });
  await test.step("Then: failure is announced without reopening the old editor or retaining a rejected card", async () => {
    await expect(page.getByRole("alert")).toContainText("Unable to create this card. Try again.");
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("button", { name: "Open cards in Japanese verbs", exact: true }).click();
    await expect(page.getByRole("button", { name: "View Rejected front", exact: true })).toHaveCount(0);
  });
});

for (const empty of [false, true]) {
  // @case PLAYWRIGHT-CARD-EDIT-05 card-edit 26 interaction normal
  // @title Apply suggested tags to the draft
  test(`PLAYWRIGHT-CARD-EDIT-05 scopes tag candidates and retains custom tags when other tags are empty=${empty}`, async ({
    page,
  }) => {
    await test.step("Given: an existing custom tag and deck-scoped candidate data", async () => {
      await launch(page, "edit");
      await command(page, "prepareTags", empty);
    });
    await test.step("When: tag editing opens and a new tag is added", async () => {
      await page.getByRole("button", { name: "Edit tags", exact: true }).click();
      await expect(page.getByRole("dialog").getByText("python", { exact: true })).toHaveCount(0);
      if (!empty) await expect(page.getByRole("dialog").getByText("chapter-1", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Add tag", exact: true }).click();
      await page
        .getByRole("textbox", { name: /Tag name/ })
        .last()
        .fill(" new custom ");
      await page.getByRole("button", { name: "Close tag editor", exact: true }).click();
    });
    await test.step("Then: the draft retains new and existing selections without saving the card", async () => {
      await page.getByRole("button", { name: "Edit tags", exact: true }).click();
      await expect(page.getByRole("textbox", { name: /Tag name/ }).last()).toHaveValue("new custom");
      await page.keyboard.press("Escape");
      expect(await readEvents(page)).toEqual([]);
    });
  });
}

for (const tagged of [false, true])
  for (const addTag of [false, true]) {
    // @case PLAYWRIGHT-CARD-CREATE-12 card-create 17 interaction normal
    // @title Select existing tags and add new tags
    test(`PLAYWRIGHT-CARD-CREATE-12 creates with deck-scoped tags tagged=${tagged} new=${addTag}`, async ({ page }) => {
      await test.step("Given: a new card and the specified candidate availability", async () => {
        await launch(page, tagged ? "create-mobile" : "create-pending");
        await fill(page, "Created tag front", "Created tag back");
      });
      await test.step("When: existing candidates and a whitespace-padded custom tag are selected", async () => {
        await page.getByRole("button", { name: "Edit tags", exact: true }).click();
        await expect(page.getByRole("dialog").getByText("python", { exact: true })).toHaveCount(0);
        if (tagged) await page.getByRole("dialog").getByText("chapter-1", { exact: true }).click();
        if (addTag) {
          await page.getByRole("button", { name: "Add tag", exact: true }).click();
          await page
            .getByRole("textbox", { name: /Tag name/ })
            .last()
            .fill(" new  tag ");
        }
        await page.getByRole("button", { name: "Close tag editor", exact: true }).click();
        await page.getByRole("button", { name: "Create card", exact: true }).click();
        await command(page, "finish");
      });
      await test.step("Then: creation preserves candidate values and appends the trimmed custom value", async () => {
        await expect(page.getByRole("button", { name: "View Created tag front", exact: true })).toBeVisible();
        const event = (await readEvents(page)).find(({ name }) => name === "createCard");
        expect(event?.args[1]).toMatchObject({
          tags: [...(tagged ? ["chapter-1"] : []), ...(addTag ? ["new  tag"] : [])],
        });
      });
    });
  }
