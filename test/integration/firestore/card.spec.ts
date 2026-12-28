/**
 * @file Verifies the "card" contract with automated examples.
 * The examples make the expected behavior concrete with cases such as "should create a card",
 * "should update a card", and "should import cards".
 */

import { calculateFsrsState, type Card } from "@/entities/card";
import type { RemoteCard } from "@/entities/card/model/types";

import "@/test/initializeTestFirestore";
import { describe, expect, it, vi } from "vitest";
import {
  collection,
  updateDoc,
  doc,
  Timestamp,
  serverTimestamp,
  getDoc as readServerDoc,
  waitForPendingWrites,
  type DocumentReference,
  getDocs,
  getDocsFromServer,
  getFirestore,
  query,
  where,
} from "firebase/firestore";
import { createCard as createCardCommand, deleteCard, editCard } from "@/entities/card";
import { createDeck as createDeckCommand } from "@/entities/deck/api/firestore";
import { replaceRemoteCards } from "@/test/utils/entityFixtures";
import { replaceRemoteDecks } from "@/test/utils/entityFixtures";
import * as Uuid from "uuid";
import { createCard, createDeck, createRemoteDeckInput } from "@/test/factories";

// Adapter operations submit through the local SDK; cloud assertions wait for acknowledgement.
const getDoc = async (reference: DocumentReference) => {
  await waitForPendingWrites(reference.firestore);
  return readServerDoc(reference);
};

const uuid = Uuid.v4;

vi.mock("@/shared/firebase", async () => ({
  db: (await import("@/test/initializeTestFirestore")).testDb,
  auth: { currentUser: { uid: "uid" } },
}));

describe("firestore/card", { retry: 3 }, () => {
  const db = getFirestore();
  const newCard = createCard({
    frontText: "front text",
    backText: "back text",
    uid: "uid",
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  });

  // card needs to belong to its deck
  const initDeck = async () => {
    const id = uuid();
    await createDeckCommand("uid", createRemoteDeckInput({ id }));
    replaceRemoteDecks([createDeck({ id, uid: "uid" })]);
    return id;
  };

  // @document integration/firestore/card Card Firestore Integration | Check card creation, partial edits, import retries and logical deletion through the persistence adapter. [CARD-MANAGEMENT-01](../../e2e/card-management.md#card-management-01) [CARD-MANAGEMENT-02](../../e2e/card-management.md#card-management-02) [CARD-MANAGEMENT-05](../../e2e/card-management.md#card-management-05) [DECK-IMPORT-03](../../e2e/deck-import.md#deck-import-03) [AGENTS](./AGENTS.md#共通前提)
  // @case FIRESTORE-CARD-01 card 1 write normal
  it("[FIRESTORE-CARD-01] should create a card", async () => {
    // Given: An owned deck and a new card with front text, back text, empty tags and a unique key are available.
    const deckId = await initDeck();
    const c = {
      id: uuid(),
      deckId,
      uid: "uid",
      frontText: "front text",
      backText: "back text",
      tags: [],
      uniqueKey: "unique-key",
      currentIndex: 1,
      cardOrderIds: ["card-1"],
    } satisfies Parameters<typeof createCardCommand>[1] & { uid: string; currentIndex: number; cardOrderIds: string[] };
    // When: Create the card with extra session fields.
    await createCardCommand("uid", c);
    const data = (await getDoc(doc(db, "card", c.id))).data();
    // Then: Content, owner, key and timestamps are saved with null deletion and learning state, excluding session fields.
    expect(data).toEqual({
      ...newCard,
      deckId,
      id: c.id,
      createdAt: expect.any(Number),
      updatedAt: expect.any(Timestamp),
    });
    expect(data).not.toHaveProperty("currentIndex");
    expect(data).not.toHaveProperty("cardOrderIds");
  });

  // @case FIRESTORE-CARD-02 card 2 write normal
  it("[FIRESTORE-CARD-02] updates a card through editing", async () => {
    // Given: An owned rated card has saved content and a creation time.
    const deckId = await initDeck();
    const c = { ...newCard, deckId, id: uuid() };
    await createCardCommand("uid", c);
    const fsrs = calculateFsrsState(null, "good", 1000);
    await updateDoc(doc(db, "card", c.id), { fsrs, updatedAt: serverTimestamp() });
    const created = (await getDoc(doc(db, "card", c.id))).data();
    if (created === undefined) throw new Error("Created Card was not found");
    const n = {
      ...c,
      fsrs: undefined,
      frontText: "updated",
      currentIndex: 1,
      cardOrderIds: ["card-1"],
    } satisfies Omit<Card, "fsrs"> & { fsrs: undefined; currentIndex: number; cardOrderIds: string[] };
    replaceRemoteCards([{ ...c, fsrs }]);
    // When: Change its front to Updated without supplying learning data.
    await editCard("uid", n);
    const data = (await getDoc(doc(db, "card", n.id))).data();
    // Then: Only the front and server update time change.
    expect(data).toEqual({ ...created, frontText: "updated", updatedAt: expect.any(Timestamp) });
    expect(data?.createdAt).toBe(created.createdAt);
    expect(data).not.toHaveProperty("currentIndex");
    expect(data).not.toHaveProperty("cardOrderIds");
  });

  // @case FIRESTORE-CARD-03 card 3 write normal
  it("[FIRESTORE-CARD-03] excludes personal study fields from new Card writes", async () => {
    // Given: An owned deck and new card include retired study fields.
    const deckId = await initDeck();
    const card = {
      ...newCard,
      deckId,
      id: uuid(),
      fsrs: calculateFsrsState(null, "easy", 1000),
      difficulty: 5,
      numberOfSeen: 3,
    };
    // When: Create the card.
    await createCardCommand("uid", card);
    const data = (await getDoc(doc(db, "card", card.id))).data();
    // Then: Retired personal study fields are omitted.
    expect(data?.fsrs).toBeNull();
    expect(data).not.toHaveProperty("difficulty");
    expect(data).not.toHaveProperty("numberOfSeen");
  });

  // @case FIRESTORE-CARD-04 card 4 write normal
  it("[FIRESTORE-CARD-04] preserves a rated Card when retrying a prepared create", async () => {
    // Given: Save the initial Card under the owner's Deck, then rate it before retrying creation.
    const deckId = await initDeck();
    const c = { ...newCard, deckId, id: uuid(), frontText: "upserted" };

    await createCardCommand("uid", c);

    const data = (await getDoc(doc(db, "card", c.id))).data();
    // Given: Confirm initial creation before preparing the rated Card.
    expect(data).toEqual({ ...c, createdAt: expect.any(Number), updatedAt: expect.any(Timestamp) });
    const reference = doc(db, "card", c.id);
    await updateDoc(reference, { fsrs: calculateFsrsState(null, "good", 1000), updatedAt: serverTimestamp() });
    const rated = (await getDoc(reference)).data();

    // When: Retry creation with the same Card ID and original input.
    await createCardCommand("uid", c);

    // Then: Preserve all rated values, including FSRS and timestamps.
    expect((await getDoc(reference)).data()).toEqual(rated);
  });

  // @case FIRESTORE-CARD-05 card 5 batch error
  it("[FIRESTORE-CARD-05] reports failed imported Cards while persisting valid Cards", async () => {
    // Given: An owned Deck and separate new IDs for valid and invalid imported Cards.
    const deckId = await initDeck();
    const valid = { ...newCard, deckId, id: uuid(), frontText: "valid" };
    const invalid = { ...newCard, deckId, id: uuid(), frontText: 42 } as unknown as RemoteCard;

    // When: Create both Cards independently and wait for both outcomes before reporting failure.
    const imported = Promise.allSettled([createCardCommand("uid", valid), createCardCommand("uid", invalid)]).then(
      (results) => {
        const failure = results.find((result) => result.status === "rejected");
        if (failure?.status === "rejected") throw failure.reason;
      }
    );

    // Then: Report the failure, retain the valid Card, and confirm the invalid ID is absent on the server.
    await expect(imported).rejects.toThrow();

    const data = (await getDoc(doc(db, "card", valid.id))).data();
    expect(data).toEqual({ ...valid, createdAt: expect.any(Number), updatedAt: expect.any(Timestamp) });
    const ownedCards = await getDocsFromServer(query(collection(db, "card"), where("uid", "==", "uid")));
    const savedIds = ownedCards.docs.map((snapshot) => snapshot.id);
    expect(savedIds).toContain(valid.id);
    expect(savedIds).not.toContain(invalid.id);
  });

  // @case FIRESTORE-CARD-06 card 6 write error
  it("[FIRESTORE-CARD-06] does not recreate an existing Card deleted after import planning", async () => {
    // Given: A planned import targets a card that has since been deleted.
    const deckId = await initDeck();
    const card = { ...newCard, deckId, id: uuid(), frontText: "planned update" };
    await createCardCommand("uid", card);
    replaceRemoteDecks([createDeck({ id: deckId, uid: "uid" })]);
    replaceRemoteCards([card]);
    await deleteCard("uid", card.id);
    await waitForPendingWrites(db);

    // When: Save the planned edit.
    await editCard("uid", card);
    await waitForPendingWrites(db);
    // Then: Read back the owner's Cards and retain the existing deletion marker.
    const ownedCards = await getDocs(query(collection(db, "card"), where("uid", "==", "uid")));
    expect(ownedCards.docs.find((snapshot) => snapshot.id === card.id)?.data().deletedAt).toEqual(expect.any(Number));
  });

  // @case FIRESTORE-CARD-07 card 7 write normal
  it("[FIRESTORE-CARD-07] should logical-remove a card", async () => {
    // Given: A card exists under an owned deck.
    const deckId = await initDeck();
    const c = { ...newCard, deckId, id: uuid() };
    await createCardCommand("uid", c);
    const created = (await getDoc(doc(db, "card", c.id))).data();
    if (created === undefined) throw new Error("Created Card was not found");
    replaceRemoteCards([c]);
    // When: Delete the card.
    await deleteCard("uid", c.id);
    const data = (await getDoc(doc(db, "card", c.id))).data();
    // Then: The document remains with a numeric deletion time.
    expect(data).toEqual({ ...created, updatedAt: expect.any(Timestamp), deletedAt: expect.any(Number) });
  });

  // @case FIRESTORE-CARD-08 card 8 read normal
  it("[FIRESTORE-CARD-08] should exists a card", async () => {
    // Given: Create the owner's Card. GetDoc waits for its pending writes before reading.
    const deckId = await initDeck();
    const c = { ...newCard, deckId, id: uuid() };
    await createCardCommand("uid", c);
    // When: Read the created Card by ID inside the following assertion.
    // Then: The document exists.
    expect((await getDoc(doc(db, "card", c.id))).exists()).toBe(true);
  });
});
