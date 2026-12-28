/**
 * @file Verifies Deck persistence with automated examples.
 * The examples cover creating, updating, checking, and deleting Deck documents.
 */

import type { Deck, RemoteDeckCreateInput } from "@/entities/deck";

import "@/test/initializeTestFirestore";
import { describe, expect, it, vi } from "vitest";
import {
  doc,
  Timestamp,
  getDoc as readServerDoc,
  waitForPendingWrites,
  type DocumentReference,
  getFirestore,
  getDocFromServer,
} from "firebase/firestore";
import { createCard as createCardCommand } from "@/entities/card";
import { createDeck, deleteDeck, editDeck, subscribeDecks, getDecks, clearRemoteDecks } from "@/entities/deck";
import * as Uuid from "uuid";
import { createCard, createDeck as createDeckFixture, createRemoteDeckInput } from "@/test/factories";

// Adapter operations submit through the local SDK; cloud assertions wait for acknowledgement.
const getDoc = async (reference: DocumentReference) => {
  await waitForPendingWrites(reference.firestore);
  return readServerDoc(reference);
};

const uuid = Uuid.v4;

const toFirestoreDeck = (deck: Deck) => ({
  ...deck,
  deletedAt: null,
});

vi.mock("@/shared/firebase", async () => ({
  db: (await import("@/test/initializeTestFirestore")).testDb,
  auth: { currentUser: { uid: "uid" } },
}));

describe.concurrent("firestore/deck", { retry: 3 }, () => {
  const db = getFirestore();
  const newDeck = createDeckFixture({
    name: "new deck name",
    uid: "uid",
    createdAt: 0,
    updatedAt: 0,
  });

  // @case FIRESTORE-DECK-01 deck 1 write normal
  it("[FIRESTORE-DECK-01] should create a deck and check if exists", async () => {
    // Given: A new deck has a name, owner and obsolete fields.
    const d = {
      id: uuid(),
      name: "new deck name",

      tags: ["obsolete"],
      currentIndex: 1,
      cardOrderIds: ["card-1"],
    } satisfies RemoteDeckCreateInput & { currentIndex: number; cardOrderIds: string[]; tags: string[] };
    // When: Create the deck.
    await createDeck("uid", d);
    const data = (await getDoc(doc(db, "deck", d.id))).data();
    // Then: The deck exists with valid timestamps, isPublic: false for earlier app versions, and without obsolete fields.
    expect(data).toEqual({
      ...toFirestoreDeck(newDeck),
      id: d.id,
      isPublic: false,
      createdAt: expect.any(Number),
      updatedAt: expect.any(Timestamp),
    });
    expect(data).not.toHaveProperty("tags");
    expect(data).not.toHaveProperty("localMode");
    expect(data).not.toHaveProperty("currentIndex");
    expect(data).not.toHaveProperty("cardOrderIds");
    expect((await getDoc(doc(db, "deck", d.id))).exists()).toBe(true);
  });

  // @case FIRESTORE-DECK-02 deck 2 write normal
  it("[FIRESTORE-DECK-02] should update a deck", async () => {
    // Given: An owned deck already exists.
    const d = createRemoteDeckInput({ id: uuid(), name: newDeck.name });
    await createDeck("uid", d);
    const created = (await getDoc(doc(db, "deck", d.id))).data();
    if (created === undefined) throw new Error("Created Deck was not found");
    const n = {
      ...d,
      name: "updated",
      tags: ["obsolete"],
      currentIndex: 1,
      cardOrderIds: ["card-1"],
    };
    // When: Edit its name and category.
    await editDeck("uid", n);
    const data = (await getDoc(doc(db, "deck", d.id))).data();
    // Then: The changed fields are saved under the original identity.
    expect(data).toEqual({ ...created, name: "updated", updatedAt: expect.any(Timestamp) });
    expect(data?.createdAt).toBe(created.createdAt);
    expect(data).not.toHaveProperty("tags");
    expect(data).not.toHaveProperty("localMode");
    expect(data).not.toHaveProperty("currentIndex");
    expect(data).not.toHaveProperty("cardOrderIds");
  });

  // @case FIRESTORE-DECK-03 deck 3 write normal
  // @title Preserve either legacy line-break setting and both filters through partial Deck edits
  it.each([false, true])(
    "[FIRESTORE-DECK-03] preserves legacy convertToBr=%s through partial edits and subscriptions",
    { concurrent: false },
    async (convertToBr) => {
      // Given: Independent Deck inputs set convertToBr false or true, category language, study tags [study] with All matching, and browsing tags [browse] with Any matching.
      clearRemoteDecks();
      const deck = createRemoteDeckInput({
        id: uuid(),
        name: newDeck.name,
        category: "language",
        convertToBr,
        studyFilter: { selectedTags: ["study"], tagAndFilter: true },
        cardFilter: { selectedTags: ["browse"], tagAndFilter: false },
      });
      await createDeck("uid", deck);
      const reference = doc(db, "deck", deck.id);
      const before = (await getDocFromServer(reference)).data();
      const errors: Error[] = [];
      // When: Subscribe to the saved Deck before applying the partial edit.
      const unsubscribe = subscribeDecks("uid", (error) => errors.push(error));
      try {
        // Then: The subscription receives the saved false or true convertToBr value, original category, and independent study and browsing filters.
        await vi.waitFor(() => {
          expect(getDecks().find((value) => value.id === deck.id)).toMatchObject(deck);
        });
        // When: Partially edit the subscribed Deck name to updated and category to math, omitting convertToBr and both filters.
        await editDeck("uid", { id: deck.id, name: "updated", category: "math" });
        // Then: The subscription reflects the new values while preserving the creation time, legacy flag and both filters.
        expect((await getDocFromServer(reference)).data()).toEqual({
          ...before,
          name: "updated",
          category: "math",
          updatedAt: expect.any(Timestamp),
        });
        await vi.waitFor(() => {
          expect(getDecks().find((value) => value.id === deck.id)).toMatchObject({
            ...deck,
            name: "updated",
            category: "math",
          });
        });
        expect(errors).toEqual([]);
      } finally {
        unsubscribe();
        clearRemoteDecks();
      }
    }
  );

  // @case FIRESTORE-DECK-04 deck 4 batch normal
  // @related [FIRESTORE-INCREMENTAL-SYNC-02](./incremental-sync.md#firestore-incremental-sync-02)
  it("[FIRESTORE-DECK-04] tombstones the parent without rewriting child documents", async () => {
    // Given: Two active child cards belong to the target deck and another deck also has a card.
    const d = createRemoteDeckInput({ id: uuid(), name: newDeck.name });
    const cards = [
      createCard({ id: uuid(), deckId: d.id, uid: "uid" }),
      createCard({ id: uuid(), deckId: d.id, uid: "uid" }),
    ];
    await createDeck("uid", d);
    await Promise.all(cards.map((card) => createCardCommand("uid", card)));

    const otherDeck = createRemoteDeckInput({ id: uuid() });
    const otherCard = createCard({ id: uuid(), deckId: otherDeck.id, uid: "uid" });
    await createDeck("uid", otherDeck);
    await createCardCommand("uid", otherCard);
    const references = [
      doc(db, "deck", otherDeck.id),
      ...[...cards, otherCard].map((card) => doc(db, "card", card.id)),
    ];
    const before = await Promise.all(references.map(async (reference) => (await getDoc(reference)).data()));
    // When: Delete the target deck.
    await deleteDeck("uid", d.id);

    // Then: Only the parent receives a deletion time and all child and unrelated documents keep their contents.
    expect(await Promise.all(references.map(async (reference) => (await getDoc(reference)).data()))).toEqual(before);
    expect((await getDoc(doc(db, "deck", d.id))).data()?.deletedAt).toEqual(expect.any(Number));
    await Promise.all(
      cards.map(async (card) => expect((await getDoc(doc(db, "card", card.id))).data()?.deletedAt).toBeNull())
    );
  });

  // @case FIRESTORE-DECK-05 deck 5 batch normal
  it("[FIRESTORE-DECK-05] tombstones an empty Deck", async () => {
    // Given: An existing deck has no cards.
    const deck = createRemoteDeckInput({ id: uuid() });
    await createDeck("uid", deck);
    const reference = doc(db, "deck", deck.id);
    const before = (await getDoc(reference)).data();

    // When: Delete the deck.
    await deleteDeck("uid", deck.id);

    const deleted = await getDoc(reference);
    // Then: The parent document remains with a deletion time.
    expect(deleted.exists()).toBe(true);
    expect(deleted.data()).toEqual({ ...before, deletedAt: expect.any(Number), updatedAt: expect.any(Timestamp) });
  });
});
