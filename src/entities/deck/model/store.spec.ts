import { afterAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { deleteApp, getApp } from "firebase/app";
import { Timestamp, type QuerySnapshot } from "firebase/firestore";
import { createDeck, editDeck, deleteDeck, subscribeDecks } from "../api/firestore";
import { getDecks, clearRemoteDecks } from "./store";
import { createDeck as deckFixture } from "@/test/factories";
import type { Deck } from "./types";

const io = vi.hoisted(() => ({
  next: undefined as ((snapshot: QuerySnapshot) => void) | undefined,
  error: undefined as ((error: Error) => void) | undefined,
}));
vi.mock("firebase/firestore", async (original) => ({
  ...(await original<typeof import("firebase/firestore")>()),
  onSnapshot: (_query: unknown, _options: unknown, next: typeof io.next, error: typeof io.error) => {
    io.next = next;
    io.error = error;
    return () => {
      io.next = undefined;
      io.error = undefined;
    };
  },
  setDoc: vi.fn().mockResolvedValue(undefined),
  updateDoc: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/shared/firebase", async () => {
  const { initializeApp } = await import("firebase/app");
  const { getFirestore } = await import("firebase/firestore");
  return {
    db: getFirestore(initializeApp({ projectId: "unit-deck-store" }, "unit-deck-store")),
    auth: { currentUser: { uid: "uid", isAnonymous: false } },
  };
});
afterAll(() => deleteApp(getApp("unit-deck-store")));
beforeEach(() => clearRemoteDecks());

const first = deckFixture({
  id: "a",
  uid: "uid",
  name: "First",
  cardFilter: { selectedTags: ["one"], tagAndFilter: true },
  studyFilter: { selectedTags: ["study-one"], tagAndFilter: true },
});
const second = deckFixture({
  id: "b",
  uid: "uid",
  name: "Second",
  cardFilter: { selectedTags: ["two"], tagAndFilter: false },
  studyFilter: { selectedTags: ["study-two"], tagAndFilter: false },
});
function notify(decks: Deck[]) {
  io.next?.({
    docs: decks.map((deck) => ({
      id: deck.id,
      data: () => ({ ...deck, deletedAt: null, updatedAt: Timestamp.fromMillis(deck.updatedAt) }),
    })),
  } as unknown as QuerySnapshot);
}
function subscribe() {
  const error = vi.fn();
  const ready = vi.fn();
  onTestFinished(subscribeDecks("uid", error, ready));
  return { error, ready };
}

describe("Deck Store contracts", () => {
  // @document unit/store/deck Deck Store Unit | Check which deck changes readers can observe before and after a subscription update. [CARD-LIST-ACTIONS-01](../../e2e/card-list-actions.md#card-list-actions-01) [ACCOUNT-04](../../e2e/account.md#account-04) [AGENTS](./AGENTS.md) [incremental-sync](../../integration/firestore/incremental-sync.md) [persistence](../../e2e/persistence.md)
  // @case UNIT-STORE-DECK-01 deck 1 state-change normal
  // | Prior decks | New result |
  // | --- | --- |
  // | None | A, B |
  // | A with old name, B | Renamed A, C |
  // | A, B | None |
  it.each([
    { previous: [], incoming: [first, second] },
    { previous: [first, second], incoming: [{ ...first, name: "Changed" }, deckFixture({ id: "c", uid: "uid" })] },
    { previous: [first, second], incoming: [] },
  ])("UNIT-STORE-DECK-01 replaces previous Decks with the latest subscription result", ({ previous, incoming }) => {
    // Given: The subscription has received the previous Decks.
    subscribe();
    notify(previous);
    // When: The data source publishes the latest complete Deck result.
    notify(incoming);
    // Then: Only the current IDs and their current contents are available.
    expect(getDecks()).toEqual(incoming);
  });

  // @case UNIT-STORE-DECK-02 deck 2 scope-reset normal
  it.each([{ decks: [] }, { decks: [first, second] }])(
    "UNIT-STORE-DECK-02 clears an empty or populated Deck list",
    ({ decks }) => {
      // Given: The current subscription has received these Decks.
      subscribe();
      notify(decks);
      // When: Clear the Deck model twice.
      clearRemoteDecks();
      clearRemoteDecks();
      // Then: Previously received Decks are unavailable and repeated clearing succeeds.
      expect(getDecks()).toEqual([]);
    }
  );

  // @case UNIT-STORE-DECK-03 deck 3 state-change normal
  it("UNIT-STORE-DECK-03 waits for the creation notification while preserving another Deck", async () => {
    // Given: Only B has been received, with customized name and filtering conditions.
    subscribe();
    notify([second]);
    // When: Create A without receiving its new subscription result yet.
    await createDeck("uid", first);
    // Then: The write response leaves the received list unchanged.
    expect(getDecks()).toEqual([second]);
    // When: The subscription receives A and unchanged B.
    notify([first, second]);
    // Then: Both Decks are available exactly once with the notified contents.
    expect(getDecks()).toEqual([first, second]);
  });

  // @case UNIT-STORE-DECK-04 deck 4 state-change error
  it("UNIT-STORE-DECK-04 retains received Decks when the subscription reports an error", () => {
    // Given: A and B have different customized names and filters.
    const observer = subscribe();
    notify([first, second]);
    observer.ready.mockClear();
    const error = new Error("Deck subscription failed");
    // When: The external subscription fails before another result arrives.
    io.error?.(error);
    // Then: Received contents remain intact and failure is reported without normal completion.
    expect(getDecks()).toEqual([first, second]);
    expect(observer.error).toHaveBeenCalledWith(error);
    expect(observer.ready).not.toHaveBeenCalled();
  });

  // @case UNIT-STORE-DECK-05 deck 5 state-change normal
  it("UNIT-STORE-DECK-05 waits for edited Deck content before replacing the received value", async () => {
    // Given: A and B have already been received with different customized filters.
    subscribe();
    notify([first, second]);
    const changed = {
      ...first,
      name: "Edited",
      cardFilter: { selectedTags: ["changed"], tagAndFilter: false },
      studyFilter: { selectedTags: ["changed-study"], tagAndFilter: false },
    };
    // When: Edit A while withholding the corresponding subscription result.
    await editDeck("uid", changed);
    // Then: Both previously received Decks remain unchanged.
    expect(getDecks()).toEqual([first, second]);
    // When: The subscription publishes edited A and unchanged B.
    notify([changed, second]);
    // Then: A is replaced once and B retains every customized value.
    expect(getDecks()).toEqual([changed, second]);
  });

  // @case UNIT-STORE-DECK-06 deck 6 state-change normal
  it("UNIT-STORE-DECK-06 removes a deleted Deck only after its notification", async () => {
    // Given: A and B have been received with distinct names and filters.
    subscribe();
    notify([first, second]);
    // When: Delete A before its new subscription result arrives.
    await deleteDeck("uid", first.id);
    // Then: Both received Decks remain available until the notification.
    expect(getDecks()).toEqual([first, second]);
    // When: The data source publishes A's tombstone with unchanged B.
    io.next?.({
      docs: [first, second].map((deck) => ({
        id: deck.id,
        data: () => ({
          ...deck,
          deletedAt: deck.id === first.id ? 10 : null,
          updatedAt: Timestamp.fromMillis(deck.updatedAt),
        }),
      })),
    } as unknown as QuerySnapshot);
    // Then: Only B remains, with its original content and filters.
    expect(getDecks()).toEqual([second]);
  });
});
