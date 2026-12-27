/**
 * @file Verifies the "Query realtime subscriptions" contract with automated examples.
 * The examples make the expected behavior concrete with cases such as "delivers initial, update,
 * and delete snapshots without a cursor".
 */

import "@/test/initializeTestFirestore";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteApp, getApps } from "firebase/app";

import { createCard as createCardCommand, deleteCard, editCard, subscribeCards } from "@/entities/card";
import { createDeck, deleteDeck, editDeck, subscribeDecks } from "@/entities/deck";
import { cardStore } from "@/entities/card/model/store";
import { deckStore } from "@/entities/deck/model/store";
import { createCard, createDeck as createDeckFixture, createRemoteDeckInput } from "@/test/factories";

vi.mock("@/shared/firebase", async () => ({
  db: (await import("@/test/initializeTestFirestore")).testDb,
  auth: { currentUser: { uid: "uid" } },
}));

describe("Query realtime subscriptions", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    cardStore.setState({ cardsById: {} });
    deckStore.setState({ remoteDecks: [] });
  });

  afterAll(async () => {
    await Promise.all(getApps().map(deleteApp));
  });

  // @document integration/firestore/subscriptions Subscriptions Firestore Integration | Check the initial delivery of decks and cards and the effect of subsequent changes and cancellation. [snapshot](./snapshot.md) [FIRESTORE-SNAPSHOT-09](./snapshot.md#firestore-snapshot-09) [PLAYWRIGHT-CARD-LIST-42](../playwright/card-list.md#playwright-card-list-42) [DECK-MANAGEMENT-01](../../e2e/deck-management.md#deck-management-01) [AGENTS](./AGENTS.md#共通前提) [incremental-sync](./incremental-sync.md)
  // @case FIRESTORE-SUBSCRIPTIONS-01 subscriptions 1 read normal
  it("[FIRESTORE-SUBSCRIPTIONS-01] loads Card content from the initial snapshot", async () => {
    // Given: An owned card exists.
    const uid = "uid";
    const deck = createDeckFixture({ id: crypto.randomUUID(), uid, name: "Fetched Deck" });
    const card = createCard({
      id: crypto.randomUUID(),
      deckId: deck.id,
      uid,
      frontText: "Fetched Card",
    });
    await createDeck(uid, createRemoteDeckInput({ id: deck.id, name: deck.name }));
    deckStore.setState({ remoteDecks: [deck] });
    await createCardCommand(uid, card);

    const onError = vi.fn();
    // When: Subscribe to the prepared owner's Card content.
    const stopCards = subscribeCards(uid, onError);
    try {
      // Then: The initial result contains the saved card text.
      await vi.waitFor(() => {
        expect(Object.values(cardStore.getState().cardsById)).toContainEqual(
          expect.objectContaining({ id: card.id, frontText: "Fetched Card" })
        );
      });
      expect(onError).not.toHaveBeenCalled();
    } finally {
      stopCards();
    }
  });

  // @case FIRESTORE-SUBSCRIPTIONS-02 subscriptions 2 batch normal
  // | Initial state | Change | Visible result |
  // | --- | --- | --- |
  // | Empty | Create a deck and card | Both IDs appear |
  // | Both received | Rename the deck and change the card front | Both show Updated |
  // | Both received | Logically delete both | Both IDs disappear |
  it("[FIRESTORE-SUBSCRIPTIONS-02] delivers initial, update, and delete snapshots without a cursor", async () => {
    // Given: The owner subscribes to decks and cards.
    const uid = "uid";
    const errors: Error[] = [];
    const stopDecks = subscribeDecks(uid, (error) => errors.push(error));
    const stopCards = subscribeCards(uid, (error) => errors.push(error));

    try {
      const deck = createDeckFixture({ id: crypto.randomUUID(), uid });
      const card = createCard({ id: crypto.randomUUID(), deckId: deck.id, uid });
      // When: Create the owned Deck.
      await createDeck(uid, createRemoteDeckInput({ id: deck.id, name: deck.name }));
      // Then: The Deck subscription receives the created Deck.
      await vi.waitFor(() => {
        expect(deckStore.getState().remoteDecks).toContainEqual(expect.objectContaining({ id: deck.id }));
      });
      // When: Create the Card in the received Deck.
      await createCardCommand(uid, card);
      // Then: The Card subscription receives the created Card.
      await vi.waitFor(() => {
        expect(Object.values(cardStore.getState().cardsById)).toContainEqual(expect.objectContaining({ id: card.id }));
      });

      // When: Edit both the Deck name and Card front text to Updated.
      await editDeck(uid, { ...deck, name: "Updated" });
      await editCard(uid, { ...card, frontText: "Updated" });
      // Then: Both subscriptions deliver the Updated display values.
      await vi.waitFor(() => {
        expect(deckStore.getState().remoteDecks).toContainEqual(
          expect.objectContaining({ id: deck.id, name: "Updated" })
        );
        expect(Object.values(cardStore.getState().cardsById)).toContainEqual(
          expect.objectContaining({ id: card.id, frontText: "Updated" })
        );
      });

      // When: Logically delete both the Card and its Deck.
      await deleteCard(uid, card.id);
      await deleteDeck(uid, deck.id);
      // Then: Both deleted identities disappear without subscription errors.
      await vi.waitFor(() => {
        expect(deckStore.getState().remoteDecks.find((candidate) => candidate.id === deck.id)).toBeUndefined();
        expect(
          Object.values(cardStore.getState().cardsById).find((candidate) => candidate.id === card.id)
        ).toBeUndefined();
      });
      expect(errors).toEqual([]);
    } finally {
      stopCards();
      stopDecks();
    }
  });

  // @case FIRESTORE-SUBSCRIPTIONS-03 subscriptions 3 read normal
  it("[FIRESTORE-SUBSCRIPTIONS-03] stops changing stores after unsubscribe", async () => {
    // Given: A subscription has delivered initial data.
    const uid = "uid";
    const errors: Error[] = [];
    const stopDecks = subscribeDecks(uid, (error) => errors.push(error));
    const stopCards = subscribeCards(uid, (error) => errors.push(error));
    const deck = createDeckFixture({ id: crypto.randomUUID(), uid, name: "Before stop" });
    const card = createCard({ id: crypto.randomUUID(), deckId: deck.id, uid, frontText: "Before stop" });

    await createDeck(uid, createRemoteDeckInput({ id: deck.id, name: deck.name }));

    await vi.waitFor(() => {
      expect(deckStore.getState().remoteDecks).toContainEqual(
        expect.objectContaining({ id: deck.id, name: "Before stop" })
      );
    });

    await createCardCommand(uid, card);

    await vi.waitFor(() => {
      expect(Object.values(cardStore.getState().cardsById)).toContainEqual(
        expect.objectContaining({ id: card.id, frontText: "Before stop" })
      );
    });

    // When: Stop both subscriptions and edit their saved Deck and Card.
    stopCards();
    stopDecks();
    await editDeck(uid, { ...deck, name: "After stop" });
    await editCard(uid, { ...card, frontText: "After stop" });

    // Then: Preserve the previously received Before stop values without notifying errors.
    expect(deckStore.getState().remoteDecks).toContainEqual(
      expect.objectContaining({ id: deck.id, name: "Before stop" })
    );
    expect(Object.values(cardStore.getState().cardsById)).toContainEqual(
      expect.objectContaining({ id: card.id, frontText: "Before stop" })
    );
    expect(errors).toEqual([]);
  });
});
