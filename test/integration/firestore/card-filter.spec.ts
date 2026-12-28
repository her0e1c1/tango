import { testDb } from "@/test/initializeTestFirestore";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteApp, getApps, initializeApp } from "firebase/app";
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getFirestore,
  setDoc,
  serverTimestamp,
  Timestamp,
  updateDoc,
  waitForPendingWrites,
} from "firebase/firestore";
import { clearRemoteDecks, createDeck, editDeck, getCardFilter, getDecks, subscribeDecks } from "@/entities/deck";
import type { CardFilter } from "@/entities/deck";
import { createCard } from "@/test/factories";

vi.mock("@/shared/firebase", async () => ({
  db: (await import("@/test/initializeTestFirestore")).testDb,
  auth: { currentUser: { uid: "uid" } },
}));

const empty: CardFilter = { selectedTags: [], tagAndFilter: false };
const original: CardFilter = { selectedTags: ["tag-a", "tag-b"], tagAndFilter: true };
const replacement: CardFilter = { selectedTags: ["tag-b", "tag-c"], tagAndFilter: false };
const uid = "uid";
const errors: Error[] = [];
let stop: (() => void) | undefined;

function start() {
  stop = subscribeDecks(uid, (error) => errors.push(error));
}

function filter(id: string) {
  const deck = getDecks().find((candidate) => candidate.id === id);
  if (deck === undefined) throw new Error("Deck subscription has not arrived");
  return getCardFilter(deck);
}

async function saved(id: string) {
  await waitForPendingWrites(testDb);
  return (await getDocFromServer(doc(testDb, "deck", id))).data();
}

async function seed(cardFilter?: CardFilter) {
  const id = crypto.randomUUID();
  await createDeck(uid, {
    id,
    name: "Browse deck",
    studyFilter: { selectedTags: ["study-a"], tagAndFilter: true },
    ...(cardFilter === undefined ? {} : { cardFilter }),
  });
  await saved(id);
  await vi.waitFor(() => {
    if (JSON.stringify(filter(id)) !== JSON.stringify(cardFilter ?? empty))
      throw new Error("Filter has not synchronized");
  });
  return id;
}

async function restore(expected: [string, CardFilter][]) {
  stop?.();
  clearRemoteDecks();
  // When: Restart the subscription after discarding the previously received Decks.
  start();
  // Then: Restore each requested Deck's filter from the subscription.
  await vi.waitFor(() => {
    for (const [id, value] of expected) {
      if (JSON.stringify(filter(id)) !== JSON.stringify(value)) throw new Error("Filter has not restored");
    }
  });
}

async function relatedDocuments(deckId: string) {
  const card = createCard({ id: crypto.randomUUID(), deckId, uid });
  const references = [
    doc(testDb, "card", card.id),
    doc(testDb, "studyAnswer", crypto.randomUUID()),
    doc(testDb, "studySession", crypto.randomUUID()),
  ] as const;
  await setDoc(references[0], { ...card, deletedAt: null, updatedAt: serverTimestamp() });
  const time = Timestamp.fromMillis(123);
  await setDoc(references[1], {
    uid,
    sessionId: references[2].id,
    deckId,
    cardId: card.id,
    answer: { type: "rating", rating: "good" },
    answeredAt: time,
    createdAt: time,
    updatedAt: serverTimestamp(),
  });
  await setDoc(references[2], {
    uid,
    deckId,
    cardOrderIds: [card.id],
    currentIndex: 0,
    startedAt: time,
    lastStudiedAt: 123,
    endedAt: null,
    endReason: null,
    createdAt: time,
    updatedAt: serverTimestamp(),
  });
  const read = () => Promise.all(references.map(async (reference) => (await getDocFromServer(reference)).data()));
  return { read, before: await read() };
}

describe("Card filter persistence", () => {
  beforeEach(() => {
    // Given: The owner starts a new Deck subscription with no previously received Decks.
    clearRemoteDecks();
    errors.length = 0;
    start();
  });
  afterEach(() => {
    stop?.();
    if (errors.length > 0) throw new AggregateError(errors, "Deck subscription failed");
  });
  afterAll(async () => {
    await Promise.all(getApps().map(deleteApp));
  });

  // @document integration/firestore/card-filter Card Filter Firestore Integration | Check that tag choices and Any or All matching persist independently per deck and browsing mode. [card-list](../playwright/card-list.md) [deck-view](../playwright/deck-view.md) [CARD-LIST-ACTIONS-01](../../e2e/card-list-actions.md#card-list-actions-01) [AGENTS](./AGENTS.md#共通前提)
  // @case FIRESTORE-CARD-FILTER-01 card-filter 1 read normal
  // @title Restores independent empty browsing defaults without changing saved data
  it.each([false, true])("[FIRESTORE-CARD-FILTER-01] defaults independently with cards: %s", async (withCards) => {
    // Given: A deck has no browsing filter, with or without cards.
    const id = await seed();
    const other = await seed({ selectedTags: ["tag-other"], tagAndFilter: true });
    if (withCards) await relatedDocuments(id);
    const before = await saved(id);
    // When: Subscribe to the deck.
    await restore([
      [id, empty],
      [other, { selectedTags: ["tag-other"], tagAndFilter: true }],
    ]);
    // Then: The selection is empty and Any is used independently of study tags.
    expect(await saved(id)).toEqual(before);
    expect(await saved(id)).not.toHaveProperty("cardFilter");
  });

  // @case FIRESTORE-CARD-FILTER-02 card-filter 2 write normal
  // @title Persists and restores selected browsing tags and matching modes
  // | Selected tags | Match |
  // | --- | --- |
  // | tag-a | Any |
  // | tag-a, tag-b | All |
  // | tag-a, tag-b | Any |
  it.each([
    { selectedTags: ["tag-a"], tagAndFilter: false },
    original,
    { selectedTags: ["tag-a", "tag-b"], tagAndFilter: false },
  ])("[FIRESTORE-CARD-FILTER-02] saves and restores $selectedTags / $tagAndFilter", async (value) => {
    // Given: The deck has a study filter and the browsing choices in the table.
    const id = await seed();
    const before = await saved(id);
    // When: Save the selected browsing tags and matching mode.
    await editDeck(uid, { id, cardFilter: value });
    // Then: The saved Deck retains its other fields and contains the selected browsing filter.
    expect(await saved(id)).toEqual({ ...before, cardFilter: value, updatedAt: expect.any(Timestamp) });
    // When: Restore the Deck subscription after clearing previously received Decks.
    // Then: The subscription restores the saved browsing choices.
    await restore([[id, value]]);
  });

  // @case FIRESTORE-CARD-FILTER-03 card-filter 3 write normal
  it("[FIRESTORE-CARD-FILTER-03] replaces selections without changing study data", async () => {
    // Given: The deck already has selected browsing tags.
    const id = await seed(original);
    const related = await relatedDocuments(id);
    const before = await saved(id);
    // When: Replace the selection and read the saved deck.
    await editDeck(uid, { id, cardFilter: replacement });
    // Then: Only the replacement choices are active and study settings are unchanged.
    expect(await saved(id)).toEqual({ ...before, cardFilter: replacement, updatedAt: expect.any(Timestamp) });
    // When: Restart the Deck subscription after clearing its in-memory state.
    await restore([[id, replacement]]);
    // Then: Related Cards and learning records retain their saved values.
    expect(await related.read()).toEqual(related.before);
  });

  // @case FIRESTORE-CARD-FILTER-04 card-filter 4 write normal
  it("[FIRESTORE-CARD-FILTER-04] persists cleared filters without changing study data", async () => {
    // Given: A browsing filter and a study filter are active.
    const id = await seed(original);
    const related = await relatedDocuments(id);
    const before = await saved(id);
    // When: Clear the browsing filter.
    await editDeck(uid, { id, cardFilter: empty });
    // Then: The saved selection is empty with Any matching and study choices survive.
    expect(await saved(id)).toEqual({ ...before, cardFilter: empty, updatedAt: expect.any(Timestamp) });
    // When: Restart the Deck subscription to restore the cleared filter.
    await restore([[id, empty]]);
    // Then: Related Cards and learning records remain unchanged.
    expect(await related.read()).toEqual(related.before);
  });

  // @case FIRESTORE-CARD-FILTER-05 card-filter 5 write normal
  // @title Changes one Deck filter without changing other Decks
  // | Change to deck A | Expected filter |
  // | --- | --- |
  // | Save tag-c with Any | tag-c, Any |
  // | Clear | No tags, Any |
  it.each([{ selectedTags: ["tag-c"], tagAndFilter: false }, empty])(
    "[FIRESTORE-CARD-FILTER-05] isolates Deck changes: $selectedTags",
    async (value) => {
      // Given: Two decks have independent saved filters.
      const a = await seed({ selectedTags: ["tag-a"], tagAndFilter: true });
      const bFilter = { selectedTags: ["tag-b"], tagAndFilter: false };
      const b = await seed(bFilter);
      const c = await seed();
      const unchanged = await Promise.all([saved(b), saved(c)]);
      // When: Change or clear the first selection.
      await editDeck(uid, { id: a, cardFilter: value });
      // Then: The changed Deck stores the requested replacement filter.
      expect((await saved(a))?.cardFilter).toEqual(value);
      // When: Restore subscriptions for the changed and unchanged Decks.
      await restore([
        [a, value],
        [b, bFilter],
        [c, empty],
      ]);
      // Then: Both other Decks retain their original saved data.
      expect(await Promise.all([saved(b), saved(c)])).toEqual(unchanged);
    }
  );

  // @case FIRESTORE-CARD-FILTER-06 card-filter 6 write normal
  it("[FIRESTORE-CARD-FILTER-06] keeps browsing filters when study tags change", async () => {
    // Given: The deck has saved browsing and study tags.
    const browse = { selectedTags: ["browse-a", "browse-b"], tagAndFilter: true };
    const id = await seed(browse);
    // When: Change the study tags.
    await editDeck(uid, { id, studyFilter: { selectedTags: ["study-b"], tagAndFilter: false } });
    // Then: The browsing filter remains intact.
    expect(await saved(id)).toMatchObject({
      cardFilter: browse,
      studyFilter: { selectedTags: ["study-b"], tagAndFilter: false },
    });
    // When: Restart the subscription to restore both saved filter types.
    await restore([[id, browse]]);
    // Then: The changed study tags are restored alongside the unchanged browsing filter.
    expect(getDecks().find((deck) => deck.id === id)?.studyFilter).toEqual({
      selectedTags: ["study-b"],
      tagAndFilter: false,
    });
  });

  // @case FIRESTORE-CARD-FILTER-07 card-filter 7 read normal
  // @title Delivers independent-client filter changes without changing another Deck
  // | Incoming change | Expected filter |
  // | --- | --- |
  // | tag-c and tag-d with no matches | tag-c and tag-d, All |
  // | Clear | No tags, Any |
  it.each([{ selectedTags: ["tag-c", "tag-d"], tagAndFilter: true }, empty])(
    "[FIRESTORE-CARD-FILTER-07] receives independent connection updates: $selectedTags",
    async (value) => {
      // Given: One client is subscribed to a deck.
      const a = await seed({ selectedTags: ["tag-a"], tagAndFilter: false });
      const bFilter = { selectedTags: ["tag-b"], tagAndFilter: true };
      const b = await seed(bFilter);
      const before = await saved(b);
      const app = initializeApp({ projectId: "test" }, crypto.randomUUID());
      const writer = getFirestore(app);
      connectFirestoreEmulator(writer, import.meta.env.VITE_DB_HOST, Number(import.meta.env.VITE_DB_PORT), {
        mockUserToken: { user_id: uid, firebase: { sign_in_provider: "google.com", identities: {} } },
      });
      try {
        // When: Save the browsing filter from an independent client.
        await updateDoc(doc(writer, "deck", a), { cardFilter: value, updatedAt: serverTimestamp() });
        await waitForPendingWrites(writer);
        // Then: The subscriber receives the new selection even with zero matches.
        expect((await getDocFromServer(doc(writer, "deck", a))).data()?.cardFilter).toEqual(value);
        await vi.waitFor(() => expect(filter(a)).toEqual(value));
        expect(filter(b)).toEqual(bFilter);
        expect(await saved(b)).toEqual(before);
      } finally {
        await deleteApp(app);
      }
    }
  );
});
