import {
  collectBrowserErrors,
  documentId,
  expect,
  getDocument,
  listDocuments,
  requireDocument,
  setDocument,
  test,
} from "./utils/fixtures";
import { createAnonymousDeck } from "./utils/ui-helpers";
import { installApplicationCacheForOfflineReload } from "./utils/offline-cache";
import { setCachedCardFsrs } from "./utils/corrupt-card-cache";
import { allowOfflineDiagnostics } from "./utils/offline";
import { readProgress, readSession } from "./utils/study-helpers";

// @document e2e/persistence Persistence E2E | Check reloads, offline edits and eventual synchronization between independent browsers. [FIRESTORE-RULES-STUDY-SESSION-02](../integration/firestore/rules-study-session.md#firestore-rules-study-session-02) [FIRESTORE-RULES-DECK-01](../integration/firestore/rules-deck.md#firestore-rules-deck-01) [FIRESTORE-RULES-CARD-01](../integration/firestore/rules-card.md#firestore-rules-card-01) [STUDY-SESSION-07](./study-session.md#study-session-07) [STUDY-SESSION-12](./study-session.md#study-session-12) [AGENTS](./AGENTS.md#保存先の用語) [FIRESTORE-INCREMENTAL-SYNC-02](../integration/firestore/incremental-sync.md#firestore-incremental-sync-02) [FIRESTORE-CARD-07](../integration/firestore/card.md#firestore-card-07) [FIRESTORE-DECK-04](../integration/firestore/deck.md#firestore-deck-04)
// @case PERSISTENCE-05 persistence 3 batch normal local-deck-with-cards
test("PERSISTENCE-05 retains one anonymously created Card after an offline reload", async ({
  baseURL,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const local = await test.step("Given: An anonymous deck and its existing Cards are cached", async () => {
    await fixture.apply(page);
    const local = await createAnonymousDeck(page);
    await page.goto(`/deck/${local.deck.id}`);
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(2);
    const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
    await page.reload();
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(2);
    await stopServingWorker();
    allowOfflineDiagnostics(browserErrors);
    return local;
  });
  await test.step("When: Disconnect and create a Card with both sides", async () => {
    await context.setOffline(true);
    await page.getByRole("button", { name: "Add card", exact: true }).click();
    await page.getByRole("textbox", { name: "Front text" }).fill("Created without a network");
    await page.getByRole("tab", { name: "Back", exact: true }).click();
    await page.getByRole("textbox", { name: "Back text" }).fill("Saved in the anonymous cache");
    await page.getByRole("button", { name: "Create card", exact: true }).click();
  });
  await test.step("Then: The new Card appears once beside the existing Cards", async () => {
    await expect(page.getByRole("button", { name: "View Created without a network", exact: true })).toHaveCount(1);
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(3);
    for (const card of local.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}`, exact: true })).toBeVisible();
  });
  await test.step("When: Reload while the browser remains offline", async () => {
    await page.reload();
  });
  await test.step("Then: The created Card and every existing Card retain their contents", async () => {
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(3);
    for (const card of local.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}`, exact: true })).toBeVisible();
    await page.getByRole("button", { name: "View Created without a network", exact: true }).click();
    await page.getByRole("tab", { name: "Back", exact: true }).click();
    await expect(page.getByRole("dialog").getByText("Saved in the anonymous cache", { exact: true })).toBeVisible();
    expect(
      (await listDocuments("card")).filter(({ fields }) => fields.uid?.stringValue === fixture.user().uid)
    ).toEqual([]);
    await context.setOffline(false);
  });
});

// @case PERSISTENCE-13 persistence 4 batch normal local-deck-with-cards
test("PERSISTENCE-13 retains an anonymous CSV import after an offline reload without changing existing Cards", async ({
  baseURL,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const local =
    await test.step("Given: An anonymous account has an existing cached deck and a valid new CSV", async () => {
      await fixture.apply(page);
      const local = await createAnonymousDeck(page);
      await page.goto("/import");
      const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
      await page.reload();
      await expect(page.getByLabel("Upload a csv file")).toBeVisible();
      await stopServingWorker();
      allowOfflineDiagnostics(browserErrors);
      return local;
    });
  await test.step("When: Disconnect and import two distinct CSV Cards", async () => {
    await context.setOffline(true);
    await page.getByLabel("Upload a csv file").setInputFiles({
      name: "Offline import.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        '"offline front one","offline back one","offline","offline-one"\n"offline front two","offline back two","","offline-two"'
      ),
    });
    await expect(page.getByText("2 valid", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Add 2 cards", exact: true }).click();
  });
  await test.step("Then: Both imported Cards appear exactly once", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Offline import", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(2);
    await expect(page.getByRole("button", { name: "View offline front one", exact: true })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "View offline front two", exact: true })).toHaveCount(1);
  });
  await test.step("When: Reload the imported deck while still offline", async () => {
    await page.reload();
  });
  await test.step("Then: Imported contents persist and existing Cards remain intact", async () => {
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(2);
    await expect(page.getByRole("button", { name: "View offline front one", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "View offline front two", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "View offline front two", exact: true }).click();
    await page.getByRole("tab", { name: "Back", exact: true }).click();
    await expect(page.getByRole("dialog").getByText("offline back two", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Close card", exact: true }).click();
    await page.getByRole("button", { name: "tango", exact: true }).click();
    await page.getByRole("button", { name: `Open cards in ${local.deck.name}`, exact: true }).click();
    for (const card of local.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}`, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(2);
    expect(
      (await listDocuments("card")).filter(({ fields }) => fields.uid?.stringValue === fixture.user().uid)
    ).toEqual([]);
    await context.setOffline(false);
  });
});

// @case PERSISTENCE-12 persistence 12 batch normal local-deck-with-cards
test("PERSISTENCE-12 retains an anonymous offline Card deletion after reload and preserves the other Card", async ({
  baseURL,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const local = await test.step("Given: An anonymous deck has two cached Cards", async () => {
    await fixture.apply(page);
    const local = await createAnonymousDeck(page);
    await page.goto(`/deck/${local.deck.id}`);
    const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
    await page.reload();
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(2);
    await stopServingWorker();
    allowOfflineDiagnostics(browserErrors);
    return local;
  });
  await test.step("When: Disconnect and delete only the first Card", async () => {
    await context.setOffline(true);
    await page.getByRole("button", { name: `Open actions for ${local.first.frontText}` }).click();
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await page
      .getByRole("alertdialog", { name: "Delete card?" })
      .getByRole("button", { name: "Delete card", exact: true })
      .click();
  });
  await test.step("Then: Only the remaining Card is displayed", async () => {
    await expect(page.getByRole("button", { name: `View ${local.first.frontText}`, exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: `View ${local.second.frontText}`, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(1);
  });
  await test.step("When: Reload without reconnecting", async () => {
    await page.reload();
  });
  await test.step("Then: The deletion persists and the remaining Card retains its answer", async () => {
    await expect(page.getByRole("button", { name: `View ${local.first.frontText}`, exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(1);
    await page.getByRole("button", { name: `View ${local.second.frontText}`, exact: true }).click();
    await page.getByRole("tab", { name: "Back", exact: true }).click();
    await expect(page.getByRole("dialog").getByText(local.second.backText, { exact: true })).toBeVisible();
    await context.setOffline(false);
  });
});

// @case PERSISTENCE-06 persistence 10 batch normal google-study-session-middle
test("PERSISTENCE-06 syncs one offline answer after leaving study and resumes its next Card in another browser", async ({
  baseURL,
  browser,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const { deck, session, currentCard, nextCard, verification } =
    await test.step("Given: A cached unfinished study session and an independent client belong to the same account", async () => {
      await fixture.apply(page);
      const deck = fixture.deck();
      const session = fixture.session();
      const currentCard = fixture.card("card-2");
      const nextCard = fixture.card("card-3");
      // The offline exit returns to Home, whose header assets must be available on the first client.
      await page.goto("/");
      await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
      const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
      await page.reload();
      await expect(page.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
      await stopServingWorker();
      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      const otherContext = await browser.newContext();
      const errors = collectBrowserErrors(otherContext, baseURL);
      const otherPage = await otherContext.newPage();
      await fixture.seedPage(otherPage);
      await otherPage.goto("/");
      await expect(otherPage.getByRole("button", { name: `Continue ${deck.name}` })).toBeVisible();
      allowOfflineDiagnostics(browserErrors);
      return { deck, session, currentCard, nextCard, verification: { context: otherContext, page: otherPage, errors } };
    });
  try {
    await test.step("When: Disconnect, rate Good, and try another rating before leaving study", async () => {
      await context.setOffline(true);
      await page.getByRole("button", { name: "Swipe right: Good" }).click();
      await expect(page.getByRole("button", { name: "Swipe right: Good" })).toBeDisabled();
      await page.keyboard.press("ArrowRight");
    });
    await test.step("Then: The pending save keeps the server position unchanged", async () => {
      expect((await readSession(fixture.user().uid, deck.id))?.currentIndex).toBe(session.currentIndex);
      expect(await readProgress(currentCard.id)).toEqual({ reps: 0 });
    });
    await test.step("When: Leave study, reconnect, and close the original client after synchronization", async () => {
      await page.getByRole("button", { name: "Back to deck list" }).click();
      await expect(page).toHaveURL(/\/$/);
      await context.setOffline(false);
      await expect
        .poll(async () => (await readSession(fixture.user().uid, deck.id))?.currentIndex)
        .toBe(session.currentIndex + 1);
      await page.close();
      await verification.page.getByRole("button", { name: `Continue ${deck.name}` }).click();
    });
    await test.step("Then: The independent client resumes the next Card in the original session with one saved answer", async () => {
      await expect(verification.page.getByText(nextCard.frontText, { exact: true })).toBeVisible();
      await expect(verification.page.getByRole("slider", { name: "Study progress" })).toHaveValue(
        String(session.currentIndex + 1)
      );
      expect(await readProgress(currentCard.id)).toEqual({ reps: 1 });
      expect(await readProgress(nextCard.id)).toEqual({ reps: 0 });
      expect(await readSession(fixture.user().uid, deck.id)).toMatchObject({
        sessionId: session.sessionId,
        cardOrderIds: session.cardOrderIds,
      });
      const answers = (await listDocuments("studyAnswer")).filter(
        ({ fields }) => fields.sessionId?.stringValue === session.sessionId
      );
      expect(answers).toHaveLength(1);
      await verification.errors.assert();
    });
  } finally {
    await context.setOffline(false);
    await verification.context.close();
  }
});

// @case PERSISTENCE-03 persistence 6 write normal remote-deck-with-cards
test("PERSISTENCE-03 reflects a remote Card edit in another open client without reload", async ({
  baseURL,
  browser,
  fixture,
  namespace,
  page,
}) => {
  const { deck, card, updatedFrontText, secondaryContext, secondaryErrors, secondaryPage } =
    await test.step("Given: Two isolated browser clients seeded with the same remote card", async () => {
      const deck = fixture.deck();
      const card = fixture.card();
      const updatedFrontText = `${namespace.caseId} live update`;
      await fixture.seedRemote();
      await fixture.seedPage(page);

      const secondaryContext = await browser.newContext();
      const secondaryErrors = collectBrowserErrors(secondaryContext, baseURL);
      const secondaryPage = await secondaryContext.newPage();
      await fixture.seedPage(secondaryPage);
      return { deck, card, updatedFrontText, secondaryContext, secondaryErrors, secondaryPage };
    });

  try {
    await test.step("Given: Both clients display the original card", async () => {
      await Promise.all([page.goto(`/deck/${deck.id}`), secondaryPage.goto(`/deck/${deck.id}`)]);
      await Promise.all([
        expect(page.getByRole("button", { name: `View ${card.frontText}` })).toBeVisible(),
        expect(secondaryPage.getByRole("button", { name: `View ${card.frontText}` })).toBeVisible(),
      ]);
    });
    await test.step("When: Edit and save the card in the first client", async () => {
      await page.getByRole("button", { name: `Open actions for ${card.frontText}` }).click();
      await page.getByRole("menuitem", { name: "Edit" }).click();
      await page.getByRole("textbox", { name: "Front text" }).fill(updatedFrontText);
      await page.getByRole("button", { name: "Save changes" }).click();
    });
    await test.step("Then: The second client receives the same card edit without reload or duplication", async () => {
      await expect(page).toHaveURL(new RegExp(`/deck/${deck.id}$`));
      await expect(secondaryPage.getByRole("button", { name: `View ${updatedFrontText}` })).toBeVisible();
      await expect(secondaryPage.getByRole("button", { name: `View ${card.frontText}` })).toHaveCount(0);
      await expect
        .poll(async () => (await requireDocument("card", card.id)).fields.frontText?.stringValue)
        .toBe(updatedFrontText);

      const matchingCards = (await listDocuments("card")).filter(
        ({ fields }) =>
          fields.uid?.stringValue === card.uid &&
          fields.deckId?.stringValue === deck.id &&
          fields.uniqueKey?.stringValue === card.uniqueKey
      );
      expect(matchingCards.map(documentId)).toEqual([card.id]);
      await secondaryErrors.assert();
    });
  } finally {
    await secondaryContext.close();
  }
});

// @case PERSISTENCE-19 persistence 7 write normal remote-deck-with-cards
test("PERSISTENCE-19 keeps another client's Card edit when an open editor saves a different field", async ({
  baseURL,
  browser,
  fixture,
  namespace,
  page,
}) => {
  const { deck, card, otherFront, editorBack, otherContext, otherErrors, otherPage } =
    await test.step("Given: One client edits a card while another client of the same account lists it", async () => {
      const deck = fixture.deck();
      const card = fixture.card();
      const otherFront = `${namespace.caseId} front from other client`;
      const editorBack = `${namespace.caseId} back from editor`;
      await fixture.seedRemote();
      await fixture.seedPage(page);

      const otherContext = await browser.newContext();
      const otherErrors = collectBrowserErrors(otherContext, baseURL);
      const otherPage = await otherContext.newPage();
      await fixture.seedPage(otherPage);
      await Promise.all([page.goto(`/card/${card.id}/edit`), otherPage.goto(`/deck/${deck.id}`)]);
      await Promise.all([
        expect(page.getByRole("textbox", { name: "Front text" })).toHaveValue(card.frontText),
        expect(otherPage.getByRole("button", { name: `View ${card.frontText}` })).toBeVisible(),
      ]);
      return { deck, card, otherFront, editorBack, otherContext, otherErrors, otherPage };
    });

  try {
    await test.step("When: Another client saves a new front, then the open editor saves only a new back", async () => {
      await otherPage.getByRole("button", { name: `Open actions for ${card.frontText}` }).click();
      await otherPage.getByRole("menuitem", { name: "Edit" }).click();
      await otherPage.getByRole("textbox", { name: "Front text" }).fill(otherFront);
      await otherPage.getByRole("button", { name: "Save changes" }).click();
      await expect(otherPage.getByRole("button", { name: `View ${otherFront}` })).toBeVisible();

      await page.getByRole("tab", { name: "Back", exact: true }).click();
      await page.getByRole("textbox", { name: "Back text" }).fill(editorBack);
      await page.getByRole("button", { name: "Save changes" }).click();
    });
    await test.step("Then: Both clients keep the other client's front and the card holds both edits", async () => {
      await expect(page).toHaveURL(new RegExp(`/deck/${deck.id}$`));
      await Promise.all([
        expect(page.getByRole("button", { name: `View ${otherFront}` })).toBeVisible(),
        expect(otherPage.getByRole("button", { name: `View ${otherFront}` })).toBeVisible(),
      ]);
      await expect(page.getByRole("button", { name: `View ${card.frontText}` })).toHaveCount(0);
      await expect(otherPage.getByRole("button", { name: `View ${card.frontText}` })).toHaveCount(0);
      await expect
        .poll(async () => {
          const { fields } = await requireDocument("card", card.id);
          return { frontText: fields.frontText?.stringValue, backText: fields.backText?.stringValue };
        })
        .toEqual({ frontText: otherFront, backText: editorBack });
      await otherErrors.assert();
    });
  } finally {
    await otherContext.close();
  }
});

// @case PERSISTENCE-20 persistence 8 write normal remote-deck-with-cards
test("PERSISTENCE-20 keeps another client's display format when an open Deck editor saves only the name", async ({
  baseURL,
  browser,
  fixture,
  namespace,
  page,
}) => {
  const { deck, editorName, otherFormat, otherContext, otherErrors, otherPage } =
    await test.step("Given: Two clients of the same account have the same deck open for editing", async () => {
      const deck = fixture.deck();
      const editorName = `${namespace.caseId} name from editor`;
      const otherFormat = "typescript";
      await fixture.seedRemote();
      await fixture.seedPage(page);

      const otherContext = await browser.newContext();
      const otherErrors = collectBrowserErrors(otherContext, baseURL);
      const otherPage = await otherContext.newPage();
      await fixture.seedPage(otherPage);
      await Promise.all([page.goto(`/deck/${deck.id}/edit`), otherPage.goto(`/deck/${deck.id}/edit`)]);
      await Promise.all([
        expect(page.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(deck.name),
        expect(otherPage.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(deck.name),
      ]);
      return { deck, editorName, otherFormat, otherContext, otherErrors, otherPage };
    });

  try {
    await test.step("When: Another client saves a new display format, then the open editor saves only a new name", async () => {
      await otherPage.getByRole("combobox", { name: "Display format" }).selectOption(otherFormat);
      await otherPage.getByRole("button", { name: "Save changes" }).click();
      await expect(otherPage).toHaveURL(/\/$/);

      await page.getByRole("textbox", { name: "Deck name", exact: true }).fill(editorName);
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(page).toHaveURL(/\/$/);
    });
    await test.step("Then: Both clients list the new name and the other client keeps its display format", async () => {
      const openActions = { name: `Open actions for ${editorName}` };
      await expect(page.getByRole("button", openActions)).toBeVisible();
      await otherPage.getByRole("button", openActions).click();
      await otherPage.getByRole("menuitem", { name: "Edit" }).click();
      await expect(otherPage.getByRole("textbox", { name: "Deck name", exact: true })).toHaveValue(editorName);
      await expect(otherPage.getByRole("combobox", { name: "Display format" })).toHaveValue(otherFormat);
      const { fields } = await requireDocument("deck", deck.id);
      expect({ name: fields.name?.stringValue, category: fields.category?.stringValue }).toEqual({
        name: editorName,
        category: otherFormat,
      });
      await otherErrors.assert();
    });
  } finally {
    await otherContext.close();
  }
});

// @case PERSISTENCE-01 persistence 1 read normal two-users
test("PERSISTENCE-01 keeps remote Decks and Cards isolated by UID across reloads", async ({
  baseURL,
  browser,
  fixture,
  page,
}) => {
  const { deckA, deckB, cardA, cardB, contextB, errorsB, pageB } =
    await test.step("Given: Two accounts see only their own decks before reload", async () => {
      const deckA = fixture.deck("deck-a");
      const deckB = fixture.deck("deck-b");
      const cardA = fixture.card("card-a");
      const cardB = fixture.card("card-b");
      await fixture.seedRemote();
      await fixture.seedPage(page, { user: "user-a" });

      const contextB = await browser.newContext();
      const errorsB = collectBrowserErrors(contextB, baseURL);
      const pageB = await contextB.newPage();
      await fixture.seedPage(pageB, { user: "user-b" });

      await Promise.all([page.goto("/"), pageB.goto("/")]);
      await Promise.all([
        expect(page.getByText(deckA.name)).toBeVisible(),
        expect(pageB.getByText(deckB.name)).toBeVisible(),
      ]);
      await expect(page.getByText(deckB.name)).toHaveCount(0);
      await expect(pageB.getByText(deckA.name)).toHaveCount(0);
      return { deckA, deckB, cardA, cardB, contextB, errorsB, pageB };
    });
  await test.step("When: Reload both account clients", async () => {
    await Promise.all([page.reload(), pageB.reload()]);
  });
  await test.step("Then: Each client still sees only its own deck", async () => {
    await Promise.all([
      expect(page.getByText(deckA.name)).toBeVisible(),
      expect(pageB.getByText(deckB.name)).toBeVisible(),
    ]);
    await expect(page.getByText(deckB.name)).toHaveCount(0);
    await expect(pageB.getByText(deckA.name)).toHaveCount(0);
  });
  await test.step("When: Open each account deck card list", async () => {
    await Promise.all([
      page.getByRole("button", { name: `Open cards in ${deckA.name}` }).click(),
      pageB.getByRole("button", { name: `Open cards in ${deckB.name}` }).click(),
    ]);
  });
  await test.step("Then: Each client sees only its own cards without browser errors", async () => {
    await Promise.all([
      expect(page.getByText(cardA.frontText)).toBeVisible(),
      expect(pageB.getByText(cardB.frontText)).toBeVisible(),
    ]);
    await expect(page.getByText(cardB.frontText)).toHaveCount(0);
    await expect(pageB.getByText(cardA.frontText)).toHaveCount(0);
    await errorsB.assert();
    await contextB.close();
  });
});

// @case PERSISTENCE-02 persistence 5 batch normal remote-deck-with-cards
test("PERSISTENCE-02 syncs an offline cached Card edit after reconnecting", async ({
  baseURL,
  browser,
  browserErrors,
  context,
  fixture,
  page,
}) => {
  const { deck, card, uid } = await test.step("Given: A remote deck and card cached and reopened offline", async () => {
    const deck = fixture.deck();
    const card = fixture.card();
    const { uid } = fixture.user();
    await fixture.apply(page);

    await page.goto("/");
    await expect(page.getByText(deck.name)).toBeVisible();
    await page.getByRole("button", { name: `Open cards in ${deck.name}` }).click();
    await expect(page.getByText(card.frontText)).toBeVisible();
    await page.getByRole("button", { name: "tango" }).click();
    await expect(page).toHaveURL(/\/$/);
    const stopServingWorker = await installApplicationCacheForOfflineReload(page, baseURL);
    await page.reload();
    await expect(page.getByText(deck.name)).toBeVisible();
    await page.getByRole("button", { name: `Open cards in ${deck.name}` }).click();
    await expect(page.getByText(card.frontText)).toBeVisible();
    await page.getByRole("button", { name: "tango" }).click();
    await expect(page).toHaveURL(/\/$/);
    await stopServingWorker();

    browserErrors.allow(/console error: .*Could not reach Cloud Firestore backend/u);
    browserErrors.allow(
      /console error: Failed to load resource: .*ERR_INTERNET_DISCONNECTED.*\[http:\/\/(?:db|127\.0\.0\.1|localhost):[0-9]+\//iu
    );
    browserErrors.allow(
      /console error: Failed to load resource: net::ERR_INTERNET_DISCONNECTED \[https:\/\/www\.google\.com\/images\/cleardot\.gif\?/iu
    );
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText(deck.name)).toBeVisible();
    await page.getByRole("button", { name: `Open cards in ${deck.name}` }).click();
    await expect(page.getByText(card.frontText)).toBeVisible();
    return { deck, card, uid };
  });
  await test.step("When: Edit and submit the card while offline", async () => {
    await page.getByRole("button", { name: `Open actions for ${card.frontText}` }).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await page.locator('textarea[name="frontText"]').fill("updated offline front");
    await page.getByRole("button", { name: "Save changes" }).click();
  });
  await test.step("Then: Remote saved text remains unchanged while the edit is pending", async () => {
    await expect
      .poll(async () => (await requireDocument("card", card.id)).fields.frontText?.stringValue)
      .toBe(card.frontText);
  });
  const { verificationContext, verificationErrors, verificationPage } =
    await test.step("Given: A fresh online client opens the same remote deck", async () => {
      const verificationContext = await browser.newContext();
      const verificationErrors = collectBrowserErrors(verificationContext, baseURL);
      const verificationPage = await verificationContext.newPage();
      await fixture.seedPage(verificationPage);
      await verificationPage.goto(`/deck/${deck.id}`);
      await expect(verificationPage.getByText(card.frontText)).toBeVisible();
      return { verificationContext, verificationErrors, verificationPage };
    });
  await test.step("When: Reconnect the client with the pending edit", async () => {
    await context.setOffline(false);
  });
  await test.step("Then: The pending edit completes and appears in that client", async () => {
    await expect(page).toHaveURL(new RegExp(`/deck/${deck.id}$`));
    await expect(page.getByText("updated offline front", { exact: true })).toBeVisible();
  });
  await test.step("When: Reload the independent verification client", async () => {
    await verificationPage.reload();
  });
  await test.step("Then: The edit syncs once without duplicating decks or cards", async () => {
    await expect(verificationPage.getByText("updated offline front", { exact: true })).toBeVisible();
    await expect
      .poll(async () => (await requireDocument("card", card.id)).fields.frontText?.stringValue)
      .toBe("updated offline front");

    const deckIds = (await listDocuments("deck"))
      .filter((document) => document.fields.uid?.stringValue === uid && document.fields.name?.stringValue === deck.name)
      .map(documentId);
    const cardIds = (await listDocuments("card"))
      .filter(
        (document) =>
          document.fields.uid?.stringValue === uid &&
          document.fields.deckId?.stringValue === deck.id &&
          document.fields.uniqueKey?.stringValue === card.uniqueKey
      )
      .map(documentId);
    expect(deckIds).toEqual([deck.id]);
    expect(cardIds).toEqual([card.id]);
    await verificationErrors.assert();
    await verificationContext.close();
  });
});

// @case PERSISTENCE-04 persistence 9 batch normal local-deck-with-cards
test("PERSISTENCE-04 restores anonymous Deck and Card edits after reload", async ({ fixture, page, namespace }) => {
  const { updatedName, updatedFrontText, deck, card } =
    await test.step("Given: An anonymous deck and card ready for local edits", async () => {
      const updatedName = `${namespace.caseId} local deck update`;
      const updatedFrontText = `${namespace.caseId} local card update`;
      await fixture.apply(page);
      const local = await createAnonymousDeck(page);
      const { deck, first: card } = local;

      await page.goto("/");
      return { updatedName, updatedFrontText, deck, card };
    });
  await test.step("When: Edit and save the local deck name", async () => {
    await page.getByRole("button", { name: `Open actions for ${deck.name}` }).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await page.getByRole("textbox", { name: "Deck name", exact: true }).fill(updatedName);
    await page.getByRole("button", { name: "Save changes" }).click();
  });
  await test.step("Then: Local saving returns to the deck list", async () => {
    await expect(page).toHaveURL(/\/$/);
  });
  await test.step("When: Open the renamed deck and save a changed card front", async () => {
    await page.getByRole("button", { name: `Open cards in ${updatedName}` }).click();
    await page.getByRole("button", { name: `Open actions for ${card.frontText}` }).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await page.getByRole("textbox", { name: "Front text" }).fill(updatedFrontText);
    await page.getByRole("button", { name: "Save changes" }).click();
  });
  await test.step("Then: Local card saving returns to its deck", async () => {
    await expect(page).toHaveURL(new RegExp(`/deck/${deck.id}$`));
  });
  await test.step("When: Reload the card list", async () => {
    await page.reload();
  });
  await test.step("Then: The local card edit is restored", async () => {
    await expect(page.getByRole("button", { name: `View ${updatedFrontText}` })).toBeVisible();
  });
  await test.step("When: Return to the deck list", async () => {
    await page.goto("/");
  });
  await test.step("Then: Local edits remain visible without remote records", async () => {
    await expect(page.getByRole("button", { name: `Open cards in ${updatedName}` })).toBeVisible();
    expect(await getDocument("deck", deck.id)).toBeUndefined();
    expect(await getDocument("card", card.id)).toBeUndefined();
  });
});

// @case PERSISTENCE-18 persistence 13 read error empty
test("PERSISTENCE-18 tells an anonymous second tab that it cannot save", async ({ fixture, page, context }) => {
  const secondTab = await test.step("Given: An anonymous tab shows the deck list", async () => {
    await fixture.apply(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Decks" })).toBeVisible();
    const secondTab = await context.newPage();
    await fixture.seedPage(secondTab);
    return secondTab;
  });
  await test.step("When: Open Tango in a second tab of the same browser", async () => {
    await secondTab.goto("/");
  });
  await test.step("Then: Only the second tab is blocked with a reload hint that also covers a lack of storage space", async () => {
    await expect(secondTab.getByRole("heading", { level: 1, name: "Can't save in this tab" })).toBeVisible();
    await expect(secondTab.getByText("Use that one, or close it and reload this tab.")).toBeVisible();
    await expect(secondTab.getByText("Free up space on this device and reload")).toBeVisible();
    await expect(secondTab.getByText("If this keeps happening, delete Tango's site data")).toBeVisible();
    await expect(secondTab.getByText("This permanently deletes your anonymous data.")).toBeVisible();
    await expect(secondTab.getByRole("button", { name: "Reload" })).toBeEnabled();
    await expect(secondTab.getByRole("heading", { level: 1, name: "Decks" })).toHaveCount(0);
    await expect(secondTab.getByRole("button", { name: "Add", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add", exact: true })).toBeEnabled();
  });
});

async function openStorageMaintenance(page: import("@playwright/test").Page) {
  // Unload the SDK before evicting its cache, leaving the signed-in account intact.
  await page.route("**/storage-maintenance", (route) =>
    route.fulfill({ contentType: "text/html", body: "<html><body>Storage maintenance</body></html>" })
  );
  await page.goto("/storage-maintenance");
  await page.evaluate(async () => {
    for (const { name } of await indexedDB.databases()) {
      if (!(name?.startsWith("firestore/") || name === "tango-card-replica")) continue;
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.deleteDatabase(name);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("Firestore cache is still open"));
      });
    }
  });
}

// @case PERSISTENCE-07 persistence 14 batch error remote-deck-with-cards
test("PERSISTENCE-07 reloads server data after the SDK cache and Card replica are evicted", async ({
  fixture,
  page,
}) => {
  const { deck } = await test.step("Given: A remote deck whose cards are loaded into cache", async () => {
    const deck = fixture.deck();
    await fixture.apply(page);
    await page.goto(`/deck/${deck.id}`);
    for (const card of fixture.state.remote.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}` })).toBeVisible();
    return { deck };
  });
  await test.step("When: Evict the SDK cache and card replica, then reopen the deck", async () => {
    await openStorageMaintenance(page);
    await page.goto(`/deck/${deck.id}`);
  });
  await test.step("Then: All cards are reloaded from the server", async () => {
    for (const card of fixture.state.remote.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}` })).toBeVisible();
  });
});

// @case PERSISTENCE-08 persistence 2 read normal google-study-session-middle
test("PERSISTENCE-08 restores study progress from the SDK cache offline", async ({ fixture, page, browserErrors }) => {
  const { session, currentCard } =
    await test.step("Given: The current study card is cached before Firestore becomes unreachable", async () => {
      const deck = fixture.deck();
      const session = fixture.session();
      const currentCard = fixture.card("card-2");
      await fixture.apply(page);
      await page.goto(`/deck/${deck.id}/study`);
      await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
      browserErrors.allow(/console error: .*Could not reach Cloud Firestore backend/u);
      browserErrors.allow(
        /console error: Failed to load resource: .*ERR_INTERNET_DISCONNECTED.*\[http:\/\/(?:db|127\.0\.0\.1|localhost):[0-9]+\//iu
      );
      await page.route("http://db:*/**", (route) => route.abort("internetdisconnected"));
      return { session, currentCard };
    });
  await test.step("When: Reload study without reaching Firestore", async () => {
    await page.reload();
  });
  await test.step("Then: The current card and saved session position restore offline", async () => {
    await expect(page.getByText(currentCard.frontText, { exact: true })).toBeVisible();
    await expect(page.getByRole("slider", { name: "Study progress" })).toHaveValue(String(session.currentIndex));
  });
});

// @case PERSISTENCE-09 persistence 11 batch normal remote-deck-with-cards
test("PERSISTENCE-09 receives remote edits and tombstones after reopening", async ({ fixture, page }) => {
  const { deck, edited, deleted, unchanged } =
    await test.step("Given: A remote deck with all cards loaded before closing the application", async () => {
      const deck = fixture.deck();
      const edited = fixture.card("card-1");
      const deleted = fixture.card("card-2");
      const unchanged = fixture.card("card-3");
      await fixture.apply(page);
      await page.route("**/storage-maintenance", (route) =>
        route.fulfill({ contentType: "text/html", body: "<html><body>Closed</body></html>" })
      );
      await page.goto(`/deck/${deck.id}`);
      for (const card of fixture.state.remote.cards) {
        await expect(page.getByRole("button", { name: `View ${card.frontText}` })).toBeVisible();
      }
      return { deck, edited, deleted, unchanged };
    });
  await test.step("When: Leave the application and reopen the deck", async () => {
    await page.goto("/storage-maintenance");
    await page.goto(`/deck/${deck.id}`);
  });
  await test.step("Then: Every saved card is restored", async () => {
    for (const card of fixture.state.remote.cards)
      await expect(page.getByRole("button", { name: `View ${card.frontText}` })).toBeVisible();
  });
  await test.step("When: Close the app, edit and tombstone cards remotely, then reopen", async () => {
    await page.goto("/storage-maintenance");
    await setDocument("card", edited.id, { ...edited, frontText: "Changed while closed", updatedAt: new Date() });
    await setDocument("card", deleted.id, { ...deleted, deletedAt: Date.now(), updatedAt: new Date() });
    await page.goto(`/deck/${deck.id}`);
  });
  await test.step("Then: The edit appears, the tombstone is hidden and untouched cards remain", async () => {
    await expect(page.getByRole("button", { name: "View Changed while closed" })).toBeVisible();
    await expect(page.getByRole("button", { name: `View ${deleted.frontText}` })).toHaveCount(0);
    await expect(page.getByRole("button", { name: `View ${unchanged.frontText}` })).toBeVisible();
  });
  await test.step("When: Close the app, tombstone its deck remotely and reopen home", async () => {
    await page.goto("/storage-maintenance");
    await setDocument("deck", deck.id, { ...deck, deletedAt: Date.now(), updatedAt: new Date() });
    await page.goto("/");
  });
  await test.step("Then: The deleted deck and navigation entry are absent", async () => {
    await expect(page.getByRole("heading", { name: "No decks yet" })).toBeVisible();
    await expect(page.getByRole("button", { name: `Open cards in ${deck.name}` })).toHaveCount(0);
  });
  await test.step("When: Reload the deck list", async () => {
    await page.reload();
  });
  await test.step("Then: Deck and card tombstones remain effective", async () => {
    await expect(page.getByRole("heading", { name: "No decks yet" })).toBeVisible();
    await expect(page.getByRole("button", { name: `Open cards in ${deck.name}` })).toHaveCount(0);
  });
});

for (const allInvalid of [false, true]) {
  // @case PERSISTENCE-10 persistence 15 batch error local-deck-with-cards
  // @case PERSISTENCE-17 persistence 16 batch error local-deck-with-cards
  test(`${allInvalid ? "PERSISTENCE-17" : "PERSISTENCE-10"} starts after reopening ${allInvalid ? "all" : "one"} malformed local Cards`, async ({
    fixture,
    page,
  }) => {
    const { deck, first, second } =
      await test.step("Given: An anonymous deck whose healthy cards survived their initial reload", async () => {
        await fixture.seedPage(page);
        const { deck, first, second } = await createAnonymousDeck(page);
        await page.goto(`/deck/${deck.id}`);
        await expect(page.getByRole("button", { name: `View ${first.frontText}` })).toBeVisible();
        await expect(page.getByRole("button", { name: `View ${second.frontText}` })).toBeVisible();
        await page.reload();
        await expect(page.getByRole("button", { name: `View ${first.frontText}` })).toBeVisible();
        await expect(page.getByRole("button", { name: `View ${second.frontText}` })).toBeVisible();
        return { deck, first, second };
      });
    await test.step("When: Corrupt the selected cached card states and reopen home", async () => {
      await setCachedCardFsrs(page, second.id);
      if (allInvalid) await setCachedCardFsrs(page, first.id);
      await page.goto("/");
    });
    const { warning } =
      await test.step("Then: Startup preserves the deck and displays a recovery warning", async () => {
        await expect(page.getByRole("button", { name: `Open cards in ${deck.name}` })).toBeVisible();
        const warning = `Some saved cards could not be loaded (${allInvalid ? 2 : 1}). Their saved data is unchanged. Other saved data is still available.`;
        await expect(page.getByText(warning)).toBeVisible();
        return { warning };
      });
    await test.step("When: Open the affected deck", async () => {
      await page.getByRole("button", { name: `Open cards in ${deck.name}` }).click();
    });
    await test.step("Then: Only healthy cards remain available", async () => {
      await expect(page.getByRole("button", { name: `View ${first.frontText}` })).toHaveCount(allInvalid ? 0 : 1);
      await expect(page.getByRole("button", { name: `View ${second.frontText}` })).toHaveCount(0);
    });
    await test.step("When: Reload the affected card list", async () => {
      await page.reload();
    });
    await test.step("Then: Healthy cards and the warning restore with non-overlapping layout", async () => {
      await expect(page.getByRole("button", { name: `View ${first.frontText}` })).toHaveCount(allInvalid ? 0 : 1);
      await expect(page.getByRole("button", { name: `View ${second.frontText}` })).toHaveCount(0);
      await expect(page.getByText(warning)).toBeVisible();
    });
    await test.step("When: Repair a quarantined card in cache and reopen the deck", async () => {
      await setCachedCardFsrs(page, second.id, null);
      await page.goto(`/deck/${deck.id}`);
    });
    await test.step("Then: The repaired card returns and the warning reflects remaining invalid cards", async () => {
      await expect(page.getByRole("button", { name: `View ${second.frontText}` })).toBeVisible();
      await expect(page.getByRole("button", { name: `View ${first.frontText}` })).toHaveCount(allInvalid ? 0 : 1);
      await expect(page.getByText(warning)).toHaveCount(0);
      if (allInvalid) {
        await expect(
          page.getByText(
            "Some saved cards could not be loaded (1). Their saved data is unchanged. Other saved data is still available."
          )
        ).toBeVisible();
      }
    });
  });
}
