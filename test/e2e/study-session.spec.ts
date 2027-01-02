import {
  allowExpectedFirestoreWriteFailure,
  collectBrowserErrors,
  expect,
  failNextFirestoreWrite,
  listDocuments,
  requireDocument,
  setDocument,
  test,
} from "./utils/fixtures";
import { readProgress, readSession } from "./utils/study-helpers";
import { createAnonymousDeck, startAnonymousStudy } from "./utils/ui-helpers";
import { installApplicationCacheForOfflineReload } from "./utils/offline-cache";
import { allowOfflineDiagnostics } from "./utils/offline";
import type { Page } from "@playwright/test";

const readSelectedTags = async (deckId: string): Promise<string[]> =>
  ((await requireDocument("deck", deckId)).fields.studyFilter?.mapValue?.fields?.selectedTags?.arrayValue?.values ?? [])
    .map((value) => value.stringValue)
    .filter((value): value is string => value !== undefined);

const openTags = (page: Page) => page.locator("summary").getByText("Tags", { exact: true }).click();

// @document e2e/study-session Study Session E2E | Check starting, continuing, restarting and ending sessions and their effect on study history.
// @case STUDY-SESSION-08 study-session 9 batch normal study-tag-disclosure
test("STUDY-SESSION-08 reveals, persists, and applies an additional Study tag", async ({ fixture, page }) => {
  const { deck, targetCard, targetTag } =
    await test.step("Given: Study settings with additional tags initially hidden", async () => {
      const deck = fixture.deck();
      const targetCard = fixture.card("card-list-actions-01");
      await fixture.apply(page);
      await page.goto(`/deck/${deck.id}/start`);
      await openTags(page);

      const targetTag = page.getByRole("checkbox", { name: "tag-10", exact: true });
      await expect(targetTag).toHaveCount(0);
      return { deck, targetCard, targetTag };
    });
  await test.step("When: Reveal the remaining study tags", async () => {
    await page.getByRole("button", { name: "Show 2 more tags" }).click();
  });
  await test.step("Then: The additional target tag becomes visible", async () => {
    await expect(targetTag).toBeVisible();
  });
  await test.step("When: Select the additional study tag", async () => {
    await targetTag.locator("xpath=parent::label").click();
  });
  await test.step("Then: The filter saves automatically and allows one card", async () => {
    await expect(targetTag).toBeChecked();
    await expect(page.getByRole("button", { name: "Start 1 card" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Save filters" })).toHaveCount(0);
    await expect.poll(() => readSelectedTags(deck.id)).toEqual(["tag-10"]);
  });
  await test.step("When: Reload the study settings and reopen the tags", async () => {
    await page.reload();
    await expect(page.locator("summary").getByText("1 selected", { exact: true })).toBeVisible();
    await openTags(page);
  });
  await test.step("Then: The additional tag stays visible and selected", async () => {
    await expect(targetTag).toBeVisible();
    await expect(targetTag).toBeChecked();
  });
  await test.step("When: Start the filtered study session", async () => {
    await page.getByRole("button", { name: "Start 1 card" }).click();
  });
  await test.step("Then: The selected card is the only card in the saved session", async () => {
    await expect(page.getByText(targetCard.frontText, { exact: true })).toBeVisible();
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.cardOrderIds)
      .toEqual([targetCard.id]);
  });
});

async function completeStudy(page: Page, deck: { id: string }, cards: readonly unknown[]) {
  await page.goto(`/deck/${encodeURIComponent(deck.id)}/start`);
  await page.getByRole("button", { name: `Start ${String(cards.length)} cards` }).click();
  for (let index = 0; index < cards.length; index += 1) {
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue(String(index));
    await page.getByRole("button", { name: "Swipe right: Good" }).click();
  }
  await page.getByRole("button", { name: "Back to deck list" }).click();
  await page.getByRole("button", { name: "Study history", exact: true }).click();
}

async function expectCompletedHistory(page: Page, deck: { name: string }, cards: readonly unknown[]) {
  await expect(page.getByRole("heading", { level: 1, name: "Study history" })).toBeVisible();
  await page.getByText("Show daily counts · 30 days").click();
  await expect(page.getByRole("row")).toHaveCount(31);
  await expect(page.getByRole("row").nth(1).getByRole("cell")).toHaveText(["1", "1"]);
  await expect(page.locator("dl").first().locator("dd")).toHaveText(["1", "1"]);
  await expect(page.getByRole("radiogroup", { name: /Starts and completions in the selected period/ })).toBeVisible();
  const recent = page.getByRole("region", { name: "Recent sessions" });
  await expect(recent.getByRole("listitem")).toHaveCount(1);
  await expect(recent.getByRole("heading", { name: deck.name })).toBeVisible();
  await expect(recent.locator("dd").nth(2)).toHaveText(String(cards.length));
  await expect(recent.getByText("Completed", { exact: true })).toBeVisible();
  await expect(recent.locator("dd").nth(0)).not.toHaveText("—");
  await expect(recent.locator("dd").nth(1)).not.toHaveText("—");
}

// @case STUDY-SESSION-09 study-session 10 write normal remote-deck-with-cards
test("STUDY-SESSION-09 shows independent starts and completions after studying", async ({ fixture, page }) => {
  await test.step("Given: A remote deck ready for a complete study session", async () => {
    await fixture.apply(page);
  });
  await test.step("When: Complete study and open its history", async () => {
    await completeStudy(page, fixture.deck(), fixture.state.remote.cards);
  });
  await test.step("Then: History shows one start and one completion", async () => {
    await expectCompletedHistory(page, fixture.deck(), fixture.state.remote.cards);
  });
});

// @case STUDY-SESSION-12 study-session 11 write normal local-deck-with-cards
test("STUDY-SESSION-12 restores anonymous study history from the device cache", async ({ fixture, page }) => {
  const { deck, cards } =
    await test.step("Given: An anonymous deck with completed study history in its cache", async () => {
      await fixture.apply(page);
      const local = await createAnonymousDeck(page);
      const { deck, cards } = local;

      await completeStudy(page, deck, cards);
      await expectCompletedHistory(page, deck, cards);
      return { deck, cards };
    });
  await test.step("When: Reload anonymous study history", async () => {
    await page.reload();
  });
  await test.step("Then: History and local-only storage guidance are restored", async () => {
    await expectCompletedHistory(page, deck, cards);
    await expect(page.getByText(/Saved only in this browser/)).toBeVisible();
    await expect(page.getByText(/Cloud history may be incomplete/)).toHaveCount(0);
  });
});

const cardAt = <T>(cards: readonly T[], index: number) => {
  const card = cards[index];
  if (card === undefined) throw new Error(`Missing Card fixture at index ${String(index)}`);
  return card;
};

const swipeFrontUp = async (page: Page, frontText: string, button: "left" | "middle" | "right" = "left") => {
  const box = await page.getByRole("button", { name: frontText, exact: true }).boundingBox();
  if (box == null) throw new Error("Study card front is not visible");
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + box.height * 0.5);
  await page.mouse.down({ button });
  await page.mouse.move(x, box.y + box.height * 0.2, { steps: 5 });
  await page.mouse.up({ button });
};

const returnToDeckList = async (page: Page) => {
  await page.getByRole("button", { name: "Back to deck list" }).click();
};

// @case STUDY-SESSION-22 study-session 1 read normal study-session-middle
test("STUDY-SESSION-22 resumes cached study offline and in another browser after reopening", async ({
  baseURL,
  browser,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const { deck, currentCard, session } =
    await test.step("Given: A synchronized study session is cached in this browser", async () => {
      const deck = fixture.deck();
      const currentCard = fixture.card("card-2");
      const session = fixture.session();
      await fixture.apply(page);
      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
      await page.reload();
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      await stopServingWorker();
      allowOfflineDiagnostics(browserErrors);
      return { deck, currentCard, session };
    });
  await test.step("When: Leave study, allow time to pass, and reopen its saved URL offline", async () => {
    await returnToDeckList(page);
    await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
    // Changing the clock of an open app passes through 1970, which Firestore reports as a console error.
    await page.goto("about:blank");
    await page.clock.setFixedTime(new Date(Date.now() + 2 * 86_400_000));
    await context.setOffline(true);
    await page.goto(`/deck/${deck.id}/study`);
    await page.reload();
  });
  await test.step("Then: The cached session keeps its position without expiring", async () => {
    await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue(String(session.currentIndex));
    await expect(page.getByRole("heading", { name: "Study session unavailable." })).toHaveCount(0);
  });
  const verification =
    await test.step("When: Close this page and continue the synchronized account in an independent browser", async () => {
      await context.setOffline(false);
      await page.close();
      const otherContext = await browser.newContext();
      const errors = collectBrowserErrors(otherContext, baseURL);
      const otherPage = await otherContext.newPage();
      await fixture.seedPage(otherPage);
      await otherPage.goto("/");
      await otherPage.getByRole("button", { name: `Continue ${deck.name}` }).click();
      return { context: otherContext, page: otherPage, errors };
    });
  try {
    await test.step("Then: The independent browser resumes the same order and position", async () => {
      await expect(verification.page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      await expect(verification.page.getByRole("slider", { name: "Study progress" })).toHaveValue(
        String(session.currentIndex)
      );
      await expect
        .poll(async () => (await readSession(fixture.user().uid, deck.id))?.cardOrderIds)
        .toEqual(session.cardOrderIds);
      await expect
        .poll(async () => (await readSession(fixture.user().uid, deck.id))?.sessionId)
        .toBe(session.sessionId);
      await verification.errors.assert();
    });
  } finally {
    await verification.context.close();
  }
});

// @case STUDY-SESSION-24 study-session 2 read normal study-session-middle
test("STUDY-SESSION-24 opens the saved study URL directly without returning to the deck list", async ({
  fixture,
  page,
}) => {
  const { deck, card, session } = await test.step("Given: A remote account has a saved study position", async () => {
    await fixture.apply(page);
    return { deck: fixture.deck(), card: fixture.card("card-2"), session: fixture.session() };
  });
  await test.step("When: Open the study URL before the initial data has loaded", async () => {
    await page.goto(`/deck/${deck.id}/study`);
  });
  await test.step("Then: The same URL displays the saved card and position", async () => {
    await expect(page.getByText(card.frontText, { exact: true })).toBeVisible();
    await expect(page).toHaveURL(`/deck/${deck.id}/study`);
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue(String(session.currentIndex));
  });
  await test.step("When: Open the start screen directly", async () => {
    await page.goto(`/deck/${deck.id}/start`);
  });
  await test.step("Then: Start remains available after the initial read completes", async () => {
    await expect(
      page.getByRole("button", { name: `Start ${String(session.cardOrderIds.length)} cards`, exact: true })
    ).toBeEnabled();
  });
});

// @case STUDY-SESSION-34 study-session 3 read normal remote-deck-with-cards
test("STUDY-SESSION-34 displays cached study history during a network outage", async ({
  baseURL,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  await test.step("Given: A linked account has loaded its completed study history", async () => {
    await fixture.apply(page);
    await completeStudy(page, fixture.deck(), fixture.state.remote.cards);
    await expectCompletedHistory(page, fixture.deck(), fixture.state.remote.cards);
    const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
    await page.reload();
    await expect(page.locator("dl").first().locator("dd")).toHaveText(["1", "1"]);
    await stopServingWorker();
    allowOfflineDiagnostics(browserErrors);
  });
  await test.step("When: Disconnect and reopen study history", async () => {
    await context.setOffline(true);
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: "Study history", exact: true }).click();
  });
  await test.step("Then: The cached counts remain visible with a limited cloud-history notice", async () => {
    await expect(page.locator("dl").first().locator("dd")).toHaveText(["1", "1"]);
    await expect(page.getByRole("region", { name: "Recent sessions" }).getByRole("listitem")).toHaveCount(1);
    await expect(page.getByText(/Cloud history may be incomplete/)).toBeVisible();
    await context.setOffline(false);
  });
});

// @case STUDY-SESSION-25 study-session 12 write normal study-session-middle
test("STUDY-SESSION-25 resumes the newer active session despite clock skew on an ended session", async ({
  fixture,
  page,
}) => {
  const { deck, active, currentCard } =
    await test.step("Given: An ended session has a later device time than a newer active session", async () => {
      await fixture.apply(page);
      const deck = fixture.deck();
      const active = fixture.session();
      const now = Date.now();
      await setDocument("studySession", fixture.id("ended-session"), {
        uid: fixture.user().uid,
        deckId: deck.id,
        cardOrderIds: active.cardOrderIds,
        currentIndex: 0,
        lastStudiedAt: now + 86_400_000,
        startedAt: new Date(now + 86_400_000),
        createdAt: new Date(now - 1000),
        updatedAt: new Date(now),
        endedAt: new Date(now + 86_400_000),
        endReason: "abandoned",
      });
      await setDocument("studySession", active.sessionId, {
        uid: fixture.user().uid,
        deckId: deck.id,
        cardOrderIds: active.cardOrderIds,
        currentIndex: active.currentIndex,
        lastStudiedAt: now,
        startedAt: new Date(now),
        createdAt: new Date(now),
        updatedAt: new Date(now),
        endedAt: null,
        endReason: null,
      });
      return { deck, active, currentCard: fixture.card("card-2") };
    });
  await test.step("When: Continue the deck", async () => {
    await page.goto("/");
    await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
  });
  await test.step("Then: The newer active session resumes at its saved position", async () => {
    await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue(String(active.currentIndex));
    await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeEnabled();
  });
});

// @case STUDY-SESSION-28 study-session 13 write normal study-session-middle
test("STUDY-SESSION-28 excludes an explicitly ended unfinished session from completions", async ({ fixture, page }) => {
  const deck = await test.step("Given: An account is studying an unfinished session", async () => {
    await fixture.apply(page, { preferences: { controls: { cardSwipeUp: "GoBack" } } });
    const deck = fixture.deck();
    await page.goto(`/deck/${deck.id}/study`);
    await expect(page.getByText(fixture.card("card-2").frontText, { exact: true })).toBeVisible();
    return deck;
  });
  await test.step("When: End the current session and open study history", async () => {
    await page.getByRole("button", { name: "Swipe up: End session" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("button", { name: "Study history", exact: true }).click();
  });
  await test.step("Then: No completion is counted and the session cannot be continued", async () => {
    await expect(page.locator("dl").first().locator("dd").nth(1)).toHaveText("0");
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toHaveCount(0);
    expect(await readSession(fixture.user().uid, deck.id)).toBeUndefined();
  });
});

// @case STUDY-SESSION-29 study-session 14 batch normal study-session-middle
test("STUDY-SESSION-29 excludes unfinished study of a deleted deck from completions", async ({ fixture, page }) => {
  const deck = await test.step("Given: A deck has an unfinished study session", async () => {
    await fixture.apply(page);
    await page.goto("/");
    const deck = fixture.deck();
    await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
    return deck;
  });
  await test.step("When: Delete the deck and open study history", async () => {
    await page.getByRole("button", { name: `Open actions for ${deck.name}` }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await page
      .getByRole("alertdialog", { name: "Delete deck?" })
      .getByRole("button", { name: "Delete deck", exact: true })
      .click();
    await expect(page.getByRole("article", { name: deck.name, exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Study history", exact: true }).click();
  });
  await test.step("Then: Deleted unfinished study adds no completion and cannot be resumed", async () => {
    await expect(page.locator("dl").first().locator("dd").nth(1)).toHaveText("0");
    await page.goto(`/deck/${deck.id}/study`);
    await expect(page.getByRole("heading", { name: "Study session unavailable." })).toBeVisible();
  });
});

// @case STUDY-SESSION-27 study-session 15 write error study-session-middle
test("STUDY-SESSION-27 retains the previous position after a failed Restart and permits retry", async ({
  browserErrors,
  fixture,
  page,
}) => {
  const { deck, previous, card, fault } =
    await test.step("Given: The next attempt to replace an unfinished study session will be rejected", async () => {
      await fixture.apply(page);
      const deck = fixture.deck();
      await page.goto("/");
      await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
      allowExpectedFirestoreWriteFailure(browserErrors);
      const fault = await failNextFirestoreWrite(page, { collection: "studySession" });
      return { deck, previous: fixture.session(), card: fixture.card("card-2"), fault };
    });
  try {
    await test.step("When: Restart the deck and attempt to save a new session", async () => {
      await page.getByRole("button", { name: `Open actions for ${deck.name}` }).click();
      await page.getByRole("menuitem", { name: "Restart", exact: true }).click();
      await page
        .getByRole("button", { name: `Start ${String(previous.cardOrderIds.length)} cards`, exact: true })
        .click();
    });
    await test.step("Then: The failure leaves the original session available", async () => {
      await fault.waitForFailure();
      await expect(page.getByRole("alert")).toContainText("Unable to save");
      await page.goto("/");
      await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
      await expect(page.getByText(card.frontText, { exact: true })).toBeVisible();
      expect(await readSession(fixture.user().uid, deck.id)).toMatchObject({
        sessionId: previous.sessionId,
        cardOrderIds: previous.cardOrderIds,
        currentIndex: previous.currentIndex,
      });
    });
    await test.step("When: Retry Restart after the saving failure is removed", async () => {
      await fault.dispose();
      await returnToDeckList(page);
      await page.getByRole("button", { name: `Open actions for ${deck.name}` }).click();
      await page.getByRole("menuitem", { name: "Restart", exact: true }).click();
      await page
        .getByRole("button", { name: `Start ${String(previous.cardOrderIds.length)} cards`, exact: true })
        .click();
    });
    await test.step("Then: A new session starts at the beginning", async () => {
      await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("0");
      await expect
        .poll(async () => (await readSession(fixture.user().uid, deck.id))?.sessionId)
        .not.toBe(previous.sessionId);
    });
  } finally {
    await fault.dispose();
  }
});

// @case STUDY-SESSION-03 study-session 5 write normal study-session-middle
test("STUDY-SESSION-03 returns and continues from the same Card", async ({ fixture, page }) => {
  const { deck, session, currentCard, beforeContinue } =
    await test.step("Given: An active session left at its current card on the deck list", async () => {
      const deck = fixture.deck();
      const session = fixture.session();
      const currentCard = fixture.card("card-2");
      await fixture.apply(page);

      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      await returnToDeckList(page);
      await expect(page).toHaveURL(/\/$/);
      const beforeContinue = await readSession(fixture.user().uid, deck.id);
      return { deck, session, currentCard, beforeContinue };
    });
  await test.step("When: Continue studying the deck", async () => {
    await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
  });
  await test.step("Then: The same session and card resume with updated recency", async () => {
    await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
    await expect.poll(async () => (await readSession(fixture.user().uid, deck.id))?.sessionId).toBe(session.sessionId);
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.currentIndex)
      .toBe(session.currentIndex);
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deck.id))?.lastStudiedAt)
      .toBeGreaterThan(beforeContinue?.lastStudiedAt ?? session.lastStudiedAt);
  });
});

// @case STUDY-SESSION-04 study-session 4 write normal study-session-middle
test("STUDY-SESSION-04 restarts an in-progress Deck from a new session", async ({ fixture, page }) => {
  const { deck, cards, previous } = await test.step("Given: A deck with a previous in-progress session", async () => {
    const deck = fixture.deck();
    const { cards } = fixture.state.remote;
    const previous = fixture.session();
    await fixture.apply(page);

    await page.goto("/");
    return { deck, cards, previous };
  });
  await test.step("When: Restart the deck and begin study", async () => {
    await page.getByRole("button", { name: `Open actions for ${deck.name}` }).click();
    await page.getByRole("menuitem", { name: "Restart" }).click();
    await page.getByRole("button", { name: `Start ${String(cards.length)} cards` }).click();
  });
  await test.step("Then: A new session starts from the first card", async () => {
    await expect(page.getByText(cardAt(cards, 0).frontText, { exact: true })).toBeVisible();
    await expect
      .poll(async () => {
        const restarted = await readSession(fixture.user().uid, deck.id);
        return restarted !== undefined && restarted.sessionId !== previous.sessionId && restarted.currentIndex === 0;
      })
      .toBe(true);
  });
  await test.step("Then: The previous session is abandoned and only the new one is in progress", async () => {
    // The app saves the new session first and abandons the previous one in a separate write.
    await expect
      .poll(async () => (await requireDocument("studySession", previous.sessionId)).fields.endReason?.stringValue)
      .toBe("abandoned");
    await expect
      .poll(
        async () =>
          (await listDocuments("studySession")).filter(
            ({ fields }) =>
              fields.uid?.stringValue === fixture.user().uid &&
              fields.deckId?.stringValue === deck.id &&
              fields.endReason?.nullValue === null
          ).length
      )
      .toBe(1);
  });
});

// @case STUDY-SESSION-05 study-session 7 write normal study-session-last
test("STUDY-SESSION-05 finishes the final Card and shows the completion screen", async ({ fixture, page }) => {
  const { deck, session, finalCard } = await test.step("Given: A study session at its final card", async () => {
    const deck = fixture.deck();
    const session = fixture.session();
    const finalCard = fixture.card("card-3");
    await fixture.apply(page);

    await page.goto(`/deck/${deck.id}/study`);
    return { deck, session, finalCard };
  });
  await test.step("When: Rate the final card Easy", async () => {
    await page.getByRole("button", { name: "Swipe up: Easy" }).click();
  });
  const { backToDeckList } =
    await test.step("Then: The completion screen receives focus and describes the session", async () => {
      await expect(page).toHaveURL(`/deck/${deck.id}/study`);
      await expect(page.getByRole("heading", { name: "Study complete" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Study complete" })).toBeFocused();
      await expect(page.getByText(`Session: ${String(session.cardOrderIds.length)} cards`)).toBeVisible();
      const backToDeckList = page.getByRole("button", { name: "Back to deck list" });
      await expect(backToDeckList).toBeVisible();
      return { backToDeckList };
    });
  await test.step("When: Return to the deck list", async () => {
    await backToDeckList.click();
  });
  await test.step("Then: The completed session cannot be continued and final progress is saved", async () => {
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toHaveCount(0);
    await expect.poll(() => readProgress(finalCard.id)).toEqual({ reps: 1 });
    expect(session.currentIndex).toBe(session.cardOrderIds.length - 1);
    expect(await readSession(fixture.user().uid, deck.id)).toBeUndefined();
  });
});

// @case STUDY-SESSION-06 study-session 6 batch normal multi-study-sessions
test("STUDY-SESSION-06 keeps multiple Deck sessions independent", async ({ fixture, page }) => {
  const { deckA, deckB, sessionA, sessionB, currentCardA, currentCardB } =
    await test.step("Given: Two decks with independent active sessions", async () => {
      const deckA = fixture.deck("deck-a");
      const deckB = fixture.deck("deck-b");
      const sessionA = fixture.session("deck-a");
      const sessionB = fixture.session("deck-b");
      const currentCardA = fixture.card("card-a-1");
      const currentCardB = fixture.card("card-b-2");
      await fixture.apply(page);

      await page.goto(`/deck/${deckA.id}/study`);
      return { deckA, deckB, sessionA, sessionB, currentCardA, currentCardB };
    });
  await test.step("When: Rate a card in the first deck and leave study", async () => {
    await page.getByRole("button", { name: "Swipe up: Easy" }).click();
    await returnToDeckList(page);
  });
  await test.step("Then: The deck list opens", async () => {
    await expect(page).toHaveURL(/\/$/);
  });
  await test.step("When: Continue the second deck", async () => {
    await page.getByRole("button", { name: `Continue ${deckB.name}` }).click();
  });
  await test.step("Then: Only the first deck progress has advanced", async () => {
    await expect(page.getByText(currentCardB.frontText, { exact: true })).toBeVisible();
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deckA.id))?.currentIndex)
      .toBe(sessionA.currentIndex + 1);
    await expect
      .poll(async () => (await readSession(fixture.user().uid, deckB.id))?.currentIndex)
      .toBe(sessionB.currentIndex);
    await expect.poll(() => readProgress(currentCardA.id)).toEqual({ reps: 1 });
    await expect.poll(() => readProgress(currentCardB.id)).toEqual({ reps: 0 });
  });
});

// @case STUDY-SESSION-07 study-session 8 write normal study-session-start-local
test("STUDY-SESSION-07 preserves local-only progress and session position across reload", async ({ fixture, page }) => {
  const { deck, currentCard, nextCard } =
    await test.step("Given: An anonymous session advanced once with review scheduling enabled", async () => {
      await fixture.apply(page, { preferences: { study: { useCardInterval: true } } });
      const local = await createAnonymousDeck(page);
      const { deck } = local;
      const frontText = await startAnonymousStudy(page, deck.id);
      const currentCard = frontText === local.first.frontText ? local.first : local.second;
      const nextCard = currentCard === local.first ? local.second : local.first;

      await page.goto(`/deck/${deck.id}/study`);
      await swipeFrontUp(page, currentCard.frontText);
      await page.getByText(nextCard.frontText, { exact: true }).waitFor();
      return { deck, currentCard, nextCard };
    });
  await test.step("When: Reload the active session", async () => {
    await page.reload();
  });
  await test.step("Then: The next card front and position are restored", async () => {
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
    await expect(page.getByText(nextCard.backText, { exact: true })).toBeHidden();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue("1");
  });
  await test.step("When: Return home and continue the deck", async () => {
    await page.goto("/");
    await page.getByRole("button", { name: `Continue ${deck.name}` }).click();
  });
  await test.step("Then: The same next card resumes", async () => {
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
  });
  await test.step("When: Open the previously rated card", async () => {
    await page.goto(`/card/${currentCard.id}`);
  });
  const { dueMinute } = await test.step("Then: Its FSRS memory includes a valid next review time", async () => {
    await expect(page.getByRole("img", { name: /Forgetting curve/ })).toBeVisible();
    const nextReview = await page
      .getByRole("term")
      .filter({ hasText: /^Next review$/ })
      .locator("..")
      .locator("dd")
      .textContent();
    const dueMinute = Date.parse(nextReview ?? "");
    expect(Number.isFinite(dueMinute)).toBe(true);
    return { dueMinute };
  });
  await test.step("When: Open a later review after the saved due time", async () => {
    // Leave the app first, because changing the clock of an open app passes through 1970.
    await page.goto("about:blank");
    await page.clock.install({ time: new Date(dueMinute + 60_000) });
    await page.goto(`/deck/${deck.id}/start`);
  });
  await test.step("Then: Both saved cards are available to review again", async () => {
    await expect(page.getByRole("button", { name: "Start 2 cards", exact: true })).toBeEnabled();
  });
  await test.step("When: Start studying both due cards", async () => {
    await page.getByRole("button", { name: "Start 2 cards", exact: true }).click();
  });
  await test.step("Then: The previously rated card is first", async () => {
    await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
  });
  await test.step("When: Rate that card Good again", async () => {
    await page.getByRole("button", { name: "Swipe right: Good", exact: true }).click();
  });
  await test.step("Then: Study advances to the next card", async () => {
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
  });
  await test.step("When: Reload the active anonymous session", async () => {
    await page.reload();
  });
  await test.step("Then: The next position persists without writing any remote records", async () => {
    await expect(page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
    for (const collection of ["deck", "card", "studySession", "studyAnswer"] as const) {
      expect(
        (await listDocuments(collection)).filter(({ fields }) => fields.uid?.stringValue === fixture.user().uid)
      ).toEqual([]);
    }
  });
});
