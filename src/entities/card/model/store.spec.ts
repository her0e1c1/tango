import { afterAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { deleteApp, getApp } from "firebase/app";
import { Timestamp, type QuerySnapshot } from "firebase/firestore";
import { createCard, editCard, deleteCard, subscribeCards } from "../api/firestore";
import { getCards, findCardById, clearRemoteCards } from "./store";
import { replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { createCard as cardFixture, createDeck } from "@/test/factories";
import type { RemoteCard } from "./types";

const source = vi.hoisted(() => ({
  next: undefined as ((snapshot: QuerySnapshot) => void) | undefined,
  error: undefined as ((error: Error) => void) | undefined,
}));
vi.mock("firebase/firestore", async (original) => ({
  ...(await original<typeof import("firebase/firestore")>()),
  onSnapshot: (_query: unknown, _options: unknown, next: typeof source.next, error: typeof source.error) => {
    source.next = next;
    source.error = error;
    return () => {
      source.next = undefined;
      source.error = undefined;
    };
  },
  setDoc: vi.fn().mockResolvedValue(undefined),
  updateDoc: vi.fn().mockResolvedValue(undefined),
  getDocFromCache: vi.fn().mockResolvedValue({ exists: () => false }),
}));
vi.mock("@/shared/firebase", async () => {
  const { initializeApp } = await import("firebase/app");
  const { getFirestore } = await import("firebase/firestore");
  return {
    db: getFirestore(initializeApp({ projectId: "unit-card-store" }, "unit-card-store")),
    auth: { currentUser: { uid: "uid", isAnonymous: false } },
  };
});
afterAll(() => deleteApp(getApp("unit-card-store")));
beforeEach(() => {
  clearRemoteCards();
  replaceRemoteDecks([createDeck({ id: "deck", uid: "uid" })]);
});
const cardA = cardFixture({
  id: "a",
  deckId: "deck",
  uid: "uid",
  frontText: "Question A",
  backText: "Answer A",
  tags: ["one"],
});
const cardB = cardFixture({
  id: "b",
  deckId: "deck",
  uid: "uid",
  frontText: "Question B",
  backText: "Answer B",
  tags: ["two"],
});
async function start() {
  const error = vi.fn();
  const ready = vi.fn();
  onTestFinished(subscribeCards("uid", error, ready));
  await vi.waitFor(() => expect(source.next).toBeDefined());
  return { error, ready };
}
async function receive(cards: RemoteCard[], ready: ReturnType<typeof vi.fn>) {
  const count = ready.mock.calls.length;
  source.next?.({
    metadata: { fromCache: false, hasPendingWrites: false },
    docChanges: () =>
      cards.map((card) => ({
        type: "added",
        doc: {
          id: card.id,
          metadata: { hasPendingWrites: false },
          data: () => ({ ...card, updatedAt: Timestamp.fromMillis(card.updatedAt) }),
        },
      })),
  } as unknown as QuerySnapshot);
  await vi.waitFor(() => expect(ready.mock.calls.length).toBeGreaterThan(count));
}

describe("Card Store contracts", () => {
  // @case UNIT-STORE-CARD-01 card 1 state-change normal
  // | Prior cards | New result |
  // | --- | --- |
  // | None | A, B |
  // | A with old front, B | A with new front, C |
  // | A, B | None |
  it.each([
    { previous: [], incoming: [cardA, cardB] },
    {
      previous: [cardA, cardB],
      incoming: [{ ...cardA, frontText: "Changed A" }, cardFixture({ id: "c", uid: "uid", deckId: "deck" })],
    },
    { previous: [cardA, cardB], incoming: [] },
  ])(
    "UNIT-STORE-CARD-01 receives the latest Card list after starting a fresh subscription",
    async ({ previous, incoming }) => {
      // Given: The model contains the previous Card list and has a visible owning Deck.
      const { applyCardChanges } = await import("./store");
      applyCardChanges(previous);
      // When: Start the owner's subscription and receive its initial complete result.
      const observer = await start();
      await receive(incoming, observer.ready);
      // Then: Only the newly received Cards and their current contents are available.
      expect(getCards()).toEqual(incoming);
    }
  );

  // @case UNIT-STORE-CARD-02 card 2 scope-reset normal
  it.each([{ cards: [] }, { cards: [cardA, cardB] }])(
    "UNIT-STORE-CARD-02 clears populated and empty received Card lists",
    async ({ cards }) => {
      // Given: A subscription has received Cards belonging to the visible Deck.
      const observer = await start();
      await receive(cards, observer.ready);
      // When: Clear the Card model twice.
      clearRemoteCards();
      clearRemoteCards();
      // Then: Neither the list nor individual lookups expose a previous Card.
      expect(getCards()).toEqual([]);
      expect(findCardById(cardA.id)).toBeUndefined();
      expect(findCardById(cardB.id)).toBeUndefined();
    }
  );

  // @case UNIT-STORE-CARD-04 card 4 state-change normal
  it("UNIT-STORE-CARD-04 waits for creation notification and preserves another Card", async () => {
    // Given: Only B has been received, with customized question, answer, and tags.
    const observer = await start();
    await receive([cardB], observer.ready);
    // When: Create A before receiving its subscription notification.
    await createCard("uid", cardA);
    // Then: Only B remains visible with its original contents.
    expect(getCards()).toEqual([cardB]);
    // When: Receive created A and unchanged B.
    await receive([cardA, cardB], observer.ready);
    // Then: Both Cards appear exactly once with the notified contents.
    expect(getCards()).toEqual([cardA, cardB]);
  });

  // @case UNIT-STORE-CARD-05 card 5 state-change error
  it("UNIT-STORE-CARD-05 preserves received Cards after a subscription failure", async () => {
    // Given: A and B have distinct customized content and tags.
    const observer = await start();
    await receive([cardA, cardB], observer.ready);
    observer.ready.mockClear();
    const error = new Error("Card subscription failed");
    // When: The external subscription reports an error before another result arrives.
    source.error?.(error);
    // Then: Both Cards remain available and the failure is reported without completion.
    expect(getCards()).toEqual([cardA, cardB]);
    expect(observer.error).toHaveBeenCalledWith(error);
    expect(observer.ready).not.toHaveBeenCalled();
  });

  // @case UNIT-STORE-CARD-06 card 6 state-change normal
  it("UNIT-STORE-CARD-06 replaces edited Card content only after its notification", async () => {
    // Given: A and B have been received with distinct non-default content and tags.
    const observer = await start();
    await receive([cardA, cardB], observer.ready);
    const changed = { ...cardA, frontText: "Edited question", backText: "Edited answer", tags: ["changed"] };
    // When: Edit A before receiving the updated data source result.
    await editCard("uid", changed);
    // Then: The previous contents of A and B remain visible.
    expect(getCards()).toEqual([cardA, cardB]);
    // When: Receive edited A and unchanged B.
    await receive([changed, cardB], observer.ready);
    // Then: A appears once with edited content and B retains all original values.
    expect(getCards()).toEqual([changed, cardB]);
  });

  // @case UNIT-STORE-CARD-07 card 7 state-change normal
  it("UNIT-STORE-CARD-07 removes a deleted Card after its tombstone notification", async () => {
    // Given: A and B have distinct content and both belong to the visible Deck.
    const observer = await start();
    await receive([cardA, cardB], observer.ready);
    // When: Delete A before its subscription result is delivered.
    await deleteCard("uid", cardA.id);
    // Then: Both previous Cards remain available until that result arrives.
    expect(getCards()).toEqual([cardA, cardB]);
    // When: Receive A's deletion and unchanged B.
    await receive([{ ...cardA, deletedAt: 10 }, cardB], observer.ready);
    // Then: Only B remains and A cannot be individually retrieved.
    expect(getCards()).toEqual([cardB]);
    expect(findCardById(cardA.id)).toBeUndefined();
  });

  // @case UNIT-STORE-CARD-08 card 8 visibility normal
  it("UNIT-STORE-CARD-08 lists row-numbered Cards in row order", async () => {
    // Given: Rows 1, 2, and 10 of an imported file, received in a different order.
    const rows = [10, 2, 1].map((row) =>
      cardFixture({ id: `deck-card-${String(row)}`, deckId: "deck", uid: "uid", frontText: `Row ${String(row)}` })
    );
    const observer = await start();
    // When: Receive the Cards from the subscription.
    await receive(rows, observer.ready);
    // Then: The Cards follow the row numbers, not the character order of their IDs.
    expect(getCards().map((card) => card.frontText)).toEqual(["Row 1", "Row 2", "Row 10"]);
  });
});
