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
    // Given: Establish the shared setup used by the following cases.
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

  it.each([false, true])("[FIRESTORE-CARD-FILTER-01] defaults independently with cards: %s", async (withCards) => {
    // Given: Prepare `id`, `other`, `before` and any shared test state below.
    const id = await seed();
    const other = await seed({ selectedTags: ["tag-other"], tagAndFilter: true });
    if (withCards) await relatedDocuments(id);
    const before = await saved(id);
    // When: Exercise `restore` with the prepared inputs.
    await restore([
      [id, empty],
      [other, { selectedTags: ["tag-other"], tagAndFilter: true }],
    ]);
    // Then: Verify the expected result in the assertions below.
    expect(await saved(id)).toEqual(before);
    expect(await saved(id)).not.toHaveProperty("cardFilter");
  });

  it.each([
    { selectedTags: ["tag-a"], tagAndFilter: false },
    original,
    { selectedTags: ["tag-a", "tag-b"], tagAndFilter: false },
  ])("[FIRESTORE-CARD-FILTER-02] saves and restores $selectedTags / $tagAndFilter", async (value) => {
    // Given: Prepare `id`, `before` and any shared test state below.
    const id = await seed();
    const before = await saved(id);
    // When: Exercise `editDeck` with the prepared inputs.
    await editDeck(uid, { id, cardFilter: value });
    // Then: Verify the expected result in the assertions below.
    expect(await saved(id)).toEqual({ ...before, cardFilter: value, updatedAt: expect.any(Timestamp) });
    // When: Exercise `restore` with the prepared inputs.
    await restore([[id, value]]);
  });

  it("[FIRESTORE-CARD-FILTER-03] replaces selections without changing study data", async () => {
    // Given: Prepare `id`, `related`, `before` and any shared test state below.
    const id = await seed(original);
    const related = await relatedDocuments(id);
    const before = await saved(id);
    // When: Exercise `editDeck` with the prepared inputs.
    await editDeck(uid, { id, cardFilter: replacement });
    // Then: Verify the expected result in the assertions below.
    expect(await saved(id)).toEqual({ ...before, cardFilter: replacement, updatedAt: expect.any(Timestamp) });
    // When: Exercise `restore` with the prepared inputs.
    await restore([[id, replacement]]);
    // Then: Verify the expected result in the assertions below.
    expect(await related.read()).toEqual(related.before);
  });

  it("[FIRESTORE-CARD-FILTER-04] persists cleared filters without changing study data", async () => {
    // Given: Prepare `id`, `related`, `before` and any shared test state below.
    const id = await seed(original);
    const related = await relatedDocuments(id);
    const before = await saved(id);
    // When: Exercise `editDeck` with the prepared inputs.
    await editDeck(uid, { id, cardFilter: empty });
    // Then: Verify the expected result in the assertions below.
    expect(await saved(id)).toEqual({ ...before, cardFilter: empty, updatedAt: expect.any(Timestamp) });
    // When: Exercise `restore` with the prepared inputs.
    await restore([[id, empty]]);
    // Then: Verify the expected result in the assertions below.
    expect(await related.read()).toEqual(related.before);
  });

  it.each([{ selectedTags: ["tag-c"], tagAndFilter: false }, empty])(
    "[FIRESTORE-CARD-FILTER-05] isolates Deck changes: $selectedTags",
    async (value) => {
      // Given: Prepare `a`, `bFilter`, `b` and any shared test state below.
      const a = await seed({ selectedTags: ["tag-a"], tagAndFilter: true });
      const bFilter = { selectedTags: ["tag-b"], tagAndFilter: false };
      const b = await seed(bFilter);
      const c = await seed();
      const unchanged = await Promise.all([saved(b), saved(c)]);
      // When: Exercise `editDeck` with the prepared inputs.
      await editDeck(uid, { id: a, cardFilter: value });
      // Then: Verify the expected result in the assertions below.
      expect((await saved(a))?.cardFilter).toEqual(value);
      // When: Exercise `restore` with the prepared inputs.
      await restore([
        [a, value],
        [b, bFilter],
        [c, empty],
      ]);
      // Then: Verify the expected result in the assertions below.
      expect(await Promise.all([saved(b), saved(c)])).toEqual(unchanged);
    }
  );

  it("[FIRESTORE-CARD-FILTER-06] keeps browsing filters when study tags change", async () => {
    // Given: Prepare `browse`, `id` and any shared test state below.
    const browse = { selectedTags: ["browse-a", "browse-b"], tagAndFilter: true };
    const id = await seed(browse);
    // When: Exercise `editDeck` with the prepared inputs.
    await editDeck(uid, { id, studyFilter: { selectedTags: ["study-b"], tagAndFilter: false } });
    // Then: Verify the expected result in the assertions below.
    expect(await saved(id)).toMatchObject({
      cardFilter: browse,
      studyFilter: { selectedTags: ["study-b"], tagAndFilter: false },
    });
    // When: Exercise `restore` with the prepared inputs.
    await restore([[id, browse]]);
    // Then: Verify the expected result in the assertions below.
    expect(getDecks().find((deck) => deck.id === id)?.studyFilter).toEqual({
      selectedTags: ["study-b"],
      tagAndFilter: false,
    });
  });

  it.each([{ selectedTags: ["tag-c", "tag-d"], tagAndFilter: true }, empty])(
    "[FIRESTORE-CARD-FILTER-07] receives independent connection updates: $selectedTags",
    async (value) => {
      // Given: Prepare `a`, `bFilter`, `b` and any shared test state below.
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
        // When: Exercise `updateDoc` with the prepared inputs.
        await updateDoc(doc(writer, "deck", a), { cardFilter: value, updatedAt: serverTimestamp() });
        await waitForPendingWrites(writer);
        // Then: Verify the expected result in the assertions below.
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
