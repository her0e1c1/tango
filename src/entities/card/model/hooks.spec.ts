import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Timestamp } from "firebase/firestore";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

import { createCard, createDeck } from "@/test/factories";
import { replaceRemoteCards, replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { calculateFsrsState } from "./fsrs";
import {
  useCard,
  useCards,
  useCardsByDeckId,
  useHasCards,
  useInvalidCardCount,
  useInvalidCardIds,
  useSnapshotTime,
} from "./hooks";
import { applyCardChanges, clearRemoteCards, getCards, getCardsByDeckId } from "./store";
import { parseLocalCardDocuments } from "../api/document";

describe("Card visibility hooks [PLAYWRIGHT-CARD-LIST-42 PLAYWRIGHT-DECK-VIEW-04]", () => {
  beforeEach(() => {
    // Given: The initial Card and Deck lists are empty.
    clearRemoteCards();
    replaceRemoteDecks([]);
  });

  afterEach(() => {
    clearRemoteCards();
    replaceRemoteDecks([]);
  });

  it("PLAYWRIGHT-STUDY-SESSION-START-13 scopes unreadable Cards by their readable Deck and owner fields", () => {
    // Given: Two visible Decks have damaged Cards and a third damaged Card has no readable Deck identity.
    const firstDeck = createDeck({ id: "first-deck", uid: "owner" });
    const otherDeck = createDeck({ id: "other-deck", uid: "owner" });
    const first = createCard({ id: "first-card", deckId: firstDeck.id, uid: firstDeck.uid });
    const other = createCard({ id: "other-card", deckId: otherDeck.id, uid: otherDeck.uid });
    replaceRemoteDecks([firstDeck, otherDeck]);
    const parsed = parseLocalCardDocuments([
      { id: first.id, value: { ...first, fsrs: {}, updatedAt: Timestamp.fromMillis(first.updatedAt) } },
      { id: other.id, value: { ...other, fsrs: {}, updatedAt: Timestamp.fromMillis(other.updatedAt) } },
      {
        id: "unknown-card",
        value: { ...first, deckId: undefined, fsrs: {}, updatedAt: Timestamp.fromMillis(first.updatedAt) },
      },
    ]);
    applyCardChanges(parsed.cards, { invalidCards: parsed.invalidCards });
    // When: Read the unreadable counts for each Deck and the global warning.
    const { result } = renderHook(() => ({
      first: useInvalidCardCount(firstDeck.id),
      other: useInvalidCardCount(otherDeck.id),
      all: useInvalidCardIds(),
    }));

    // Then: Each Deck counts only its own Card while the global warning also includes unknown data.
    expect(result.current).toEqual({ first: 1, other: 1, all: [first.id, other.id, "unknown-card"] });

    // When: A valid replacement repairs the first Card.
    act(() => applyCardChanges([first]));
    // Then: Its Deck's warning clears without removing the other Deck's or unknown diagnostics.
    expect(result.current).toEqual({ first: 0, other: 1, all: [other.id, "unknown-card"] });

    // When: The other Deck becomes visible under a different owner.
    act(() => replaceRemoteDecks([firstDeck, { ...otherDeck, uid: "different-owner" }]));
    // Then: The prior owner's unreadable Card cannot explain the new owner's empty Deck.
    expect(result.current).toEqual({ first: 0, other: 0, all: [other.id, "unknown-card"] });
  });

  // @document unit/store/card Card Store Unit | Check card visibility by owner and deck and the effects of subscription notifications. [PLAYWRIGHT-CARD-LIST-42](../../integration/playwright/card-list.md#playwright-card-list-42) [ACCOUNT-04](../../e2e/account.md#account-04) [AGENTS](./AGENTS.md) [incremental-sync](../../integration/firestore/incremental-sync.md) [persistence](../../e2e/persistence.md)
  // @case UNIT-STORE-CARD-03 card 3 visibility normal
  // | Available deck | Visible card |
  // | --- | --- |
  // | X by a | A |
  // | X by b | B |
  // | None | None |
  it("UNIT-STORE-CARD-03 updates Card references when the available Deck or owner changes", () => {
    // Given: Available decks and card owners can change.
    const cardA = createCard({ id: "card-a", deckId: "deck-x", uid: "user-a", tags: ["z", "a"] });
    const cardB = createCard({ id: "card-b", deckId: "deck-x", uid: "user-b", tags: ["foreign"] });
    const cardC = createCard({ id: "card-c", deckId: "deck-y", uid: "user-a", tags: ["orphan"] });
    replaceRemoteCards([cardC, cardB, cardA]);
    const { result } = renderHook(() => ({
      cards: useCards(),
      cardA: useCard(cardA.id),
      cardB: useCard(cardB.id),
      cardC: useCard(cardC.id),
      deckX: useCardsByDeckId("deck-x"),
      deckY: useCardsByDeckId("deck-y"),
    }));

    const visibilityCases = [
      {
        decks: [createDeck({ id: "deck-x", uid: "user-a" })],
        cards: [cardA],
        cardA,
        cardB: undefined,
        tags: ["a", "z"],
      },
      {
        decks: [createDeck({ id: "deck-x", uid: "user-b" })],
        cards: [cardB],
        cardA: undefined,
        cardB,
        tags: ["foreign"],
      },
      { decks: [], cards: [], cardA: undefined, cardB: undefined, tags: [] },
    ];

    for (const scenario of visibilityCases) {
      // Given: The visible deck is owned by a, owned by b or absent.
      // When: Change the available deck or owner.
      act(() => replaceRemoteDecks(scenario.decks));

      // Then: Only cards belonging to a visible deck and the same owner are accessible.
      expect(result.current).toEqual({
        cards: scenario.cards,
        cardA: scenario.cardA,
        cardB: scenario.cardB,
        cardC: undefined,
        deckX: { cards: scenario.cards, tags: scenario.tags },
        deckY: { cards: [], tags: [] },
      });
    }
  });

  it("#1821 updates only the changed Card and its Deck subscribers", () => {
    // Given: Two visible Decks contain distinct non-default content and tags.
    const cardA = createCard({ id: "card-a", deckId: "deck-a", tags: ["old"] });
    const sibling = createCard({ id: "sibling", deckId: "deck-a", frontText: "unchanged sibling" });
    const cardB = createCard({ id: "card-b", deckId: "deck-b", frontText: "unchanged B", tags: ["keep"] });
    replaceRemoteDecks([createDeck({ id: "deck-a" }), createDeck({ id: "deck-b" })]);
    applyCardChanges([sibling, cardB, cardA]);
    const { result: deckA } = renderHook(() => useCardsByDeckId("deck-a"));
    const deckBValues: unknown[] = [];
    const { result: deckB } = renderHook(() => {
      const value = useCardsByDeckId("deck-b");
      deckBValues.push(value);
      return value;
    });
    const siblingValues: unknown[] = [];
    const { result: siblingResult } = renderHook(() => {
      const value = useCard(sibling.id);
      siblingValues.push(value);
      return value;
    });
    const { result: cardResult } = renderHook(() => useCard(cardA.id));
    const { result: allCards } = renderHook(useCards);
    const previousDeckB = deckB.current;
    const deckBRenderCount = deckBValues.length;
    const siblingRenderCount = siblingValues.length;
    const edited = { ...cardA, frontText: "edited A", tags: ["z", "a", "z"] };

    // When: A Card's content changes in Deck A.
    act(() => applyCardChanges([edited]));

    // Then: A updates, while B and the other Card keep their values without rendering again.
    expect(deckA.current).toEqual({ cards: [edited, sibling], tags: ["a", "z"] });
    expect(cardResult.current).toEqual(edited);
    expect(allCards.current).toEqual([edited, cardB, sibling]);
    expect(deckB.current).toEqual({ cards: [cardB], tags: ["keep"] });
    expect(deckB.current).toBe(previousDeckB);
    expect(siblingResult.current).toEqual(sibling);
    expect(deckBValues).toHaveLength(deckBRenderCount);
    expect(siblingValues).toHaveLength(siblingRenderCount);
  });

  it("PLAYWRIGHT-STUDY-SESSION-START-09 reads one Deck's Cards exactly as the complete list shows them", () => {
    // Given: Out-of-order Cards of one Deck among another Deck's, another owner's, orphaned and deleted Cards.
    const own = ["card-10", "card-2", "card-1"].map((id) => createCard({ id, deckId: "deck-a", uid: "owner" }));
    const removed = createCard({ id: "card-3", deckId: "deck-a", uid: "owner" });
    replaceRemoteDecks([createDeck({ id: "deck-a", uid: "owner" }), createDeck({ id: "deck-b", uid: "owner" })]);
    applyCardChanges([
      ...own,
      removed,
      createCard({ id: "card-4", deckId: "deck-b", uid: "owner" }),
      createCard({ id: "card-5", deckId: "deck-a", uid: "other-owner" }),
      createCard({ id: "card-6", deckId: "missing-deck", uid: "owner" }),
    ]);
    applyCardChanges([{ ...removed, deletedAt: 1 }]);

    // When: Read the Deck's Cards on their own.
    const cards = getCardsByDeckId("deck-a");

    // Then: They are the Deck's own Cards in row order, as in the complete list, and a missing Deck has none.
    expect(cards.map(({ id }) => id)).toEqual(["card-1", "card-2", "card-10"]);
    expect(cards).toEqual(getCards().filter(({ deckId }) => deckId === "deck-a"));
    expect(getCardsByDeckId("missing-deck")).toEqual([]);

    // When: Edit a Card and move another one into the Deck.
    const edited = { ...own[0]!, frontText: "edited" };
    const moved = createCard({ id: "card-4", deckId: "deck-a", uid: "owner" });
    act(() => applyCardChanges([edited, moved]));

    // Then: The current content and set are read.
    expect(getCardsByDeckId("deck-a")).toEqual([own[2], own[1], moved, edited]);
  });

  it("adds each Card once in deterministic order and collects only its Deck's tags", () => {
    // Given: Both Decks have Cards, with overlapping tags within Deck A.
    const cardA = createCard({ id: "a", deckId: "deck-a", tags: ["n5", "kanji"] });
    const cardZ = createCard({ id: "z", deckId: "deck-a", tags: ["kanji", "verb"] });
    const cardB = createCard({ id: "b", deckId: "deck-b", tags: ["other"] });
    replaceRemoteDecks([createDeck({ id: "deck-a" }), createDeck({ id: "deck-b" })]);
    applyCardChanges([cardZ, cardB]);
    const { result } = renderHook(() => useCardsByDeckId("deck-a"));

    // When: The same new Card occurs twice in one update.
    act(() => applyCardChanges([cardA, cardA]));

    // Then: The Deck has one copy per Card, in ID order, and sorted unique tags.
    expect(result.current).toEqual({ cards: [cardA, cardZ], tags: ["kanji", "n5", "verb"] });
  });

  it("orders a Deck's tags by number and without separating capital letters", () => {
    // Given: A visible Deck whose tags mix letter cases and numbers.
    replaceRemoteDecks([createDeck({ id: "deck-a" })]);
    applyCardChanges([createCard({ id: "a", deckId: "deck-a", tags: ["Zoo", "n10", "math", "Python", "n2", "css"] })]);

    // When: The Deck's tags are read.
    const { result } = renderHook(() => useCardsByDeckId("deck-a"));

    // Then: The tags follow the alphabet and the size of their numbers.
    expect(result.current.tags).toEqual(["css", "math", "n2", "n10", "Python", "Zoo"]);
  });

  it.each(["tombstone", "removed", "quarantined"] as const)(
    "removes a %s Card from its Deck and detail while preserving other Decks",
    (removal) => {
      // Given: Each visible Deck has one Card with distinct content.
      const cardA = createCard({ id: "a", deckId: "deck-a", frontText: "remove A", tags: ["remove"] });
      const cardB = createCard({ id: "b", deckId: "deck-b", frontText: "keep B", tags: ["keep"] });
      replaceRemoteDecks([createDeck({ id: "deck-a" }), createDeck({ id: "deck-b" })]);
      applyCardChanges([cardA, cardB]);
      const { result } = renderHook(() => ({
        deckA: useCardsByDeckId("deck-a"),
        deckB: useCardsByDeckId("deck-b"),
        card: useCard(cardA.id),
      }));

      // When: The Card is deleted, leaves the SDK result, or becomes unreadable.
      act(() => {
        if (removal === "tombstone") applyCardChanges([{ ...cardA, deletedAt: 1 }]);
        else if (removal === "removed") applyCardChanges([], { removedCardIds: [cardA.id] });
        else applyCardChanges([], { invalidCards: new Map([[cardA.id, { uid: cardA.uid, deckId: cardA.deckId }]]) });
      });

      // Then: Only Deck A loses its Card and tags.
      expect(result.current).toEqual({
        deckA: { cards: [], tags: [] },
        deckB: { cards: [cardB], tags: ["keep"] },
        card: undefined,
      });
    }
  );

  it("reindexes a changed Deck and clears previous memberships on reset", () => {
    // Given: A visible Card belongs to Deck A, while Deck B is empty.
    const card = createCard({ id: "card", deckId: "deck-a", tags: ["moving"] });
    replaceRemoteDecks([createDeck({ id: "deck-a" }), createDeck({ id: "deck-b" })]);
    applyCardChanges([card]);
    const { result, rerender } = renderHook(({ deckId }) => useCardsByDeckId(deckId), {
      initialProps: { deckId: "deck-a" },
    });
    const moved = { ...card, deckId: "deck-b" };

    // When: A later acquired value belongs to Deck B instead.
    act(() => applyCardChanges([moved]));

    // Then: A loses the Card and a mounted consumer can switch to B.
    expect(result.current).toEqual({ cards: [], tags: [] });
    rerender({ deckId: "deck-b" });
    expect(result.current).toEqual({ cards: [moved], tags: ["moving"] });

    // When: The account's acquired Cards are cleared, then a new value arrives.
    act(clearRemoteCards);
    // Then: The previous membership and tags are gone.
    expect(result.current).toEqual({ cards: [], tags: [] });
    // When: The same Card arrives again for A.
    act(() => applyCardChanges([card]));
    rerender({ deckId: "deck-a" });
    // Then: It is visible exactly once in its current Deck.
    expect(result.current).toEqual({ cards: [card], tags: ["moving"] });
  });

  it("UNIT-STORE-CARD-03 scopes the Card-availability hint to visible owners", () => {
    // Given: Only a foreign-owner Card exists in the visible Deck.
    const deck = createDeck({ id: "deck", uid: "owner" });
    const card = createCard({ id: "card", deckId: deck.id, uid: "foreign" });
    replaceRemoteDecks([deck]);
    applyCardChanges([card]);
    const { result } = renderHook(useHasCards);
    expect(result.current).toBe(false);

    // When: A matching-owner value is acquired.
    act(() => applyCardChanges([{ ...card, uid: deck.uid }]));
    // Then: The availability hint becomes true.
    expect(result.current).toBe(true);

    // When: The Deck becomes unavailable while the Card stays cached.
    act(() => replaceRemoteDecks([]));
    // Then: Hidden Cards do not count as available.
    expect(result.current).toBe(false);
  });
});

describe("PLAYWRIGHT-CARD-VIEW-07 memory reference time", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  it("holds a snapshot until the card, schedule, or foreground changes", () => {
    // Given: Prepare `at`, `clock`, `schedule` and any shared test state below.
    const at = Date.UTC(2026, 8, 21);
    const clock = vi.spyOn(Date, "now").mockReturnValue(at);
    const schedule = calculateFsrsState(null, "good", at);
    const { result, rerender } = renderHook(({ id, value }) => useSnapshotTime(id, value), {
      initialProps: { id: "first", value: schedule },
    });
    expect(result.current).toBe(at);
    // When: Advance wall time and rerender the same Card and schedule.
    clock.mockReturnValue(at + 60_000);
    rerender({ id: "first", value: schedule });
    // Then: Retain the existing reference time.
    expect(result.current).toBe(at);
    // When: Rerender with an equivalent schedule object.
    rerender({ id: "first", value: structuredClone(schedule) });
    // Then: Object identity alone does not refresh the reference time.
    expect(result.current).toBe(at);
    // When: Select a different Card with the same schedule.
    rerender({ id: "second", value: schedule });
    // Then: Capture the current wall time for the newly selected Card.
    expect(result.current).toBe(at + 60_000);
    // When: Advance time and replace the selected Card's schedule.
    clock.mockReturnValue(at + 120_000);
    rerender({ id: "second", value: calculateFsrsState(schedule, "good", at + 120_000) });
    // Then: Refresh the reference time for the changed schedule.
    expect(result.current).toBe(at + 120_000);
    clock.mockReturnValue(at + 180_000);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    // When: Exercise `act` with the prepared inputs.
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    // Then: Verify the expected result in the assertions below.
    expect(result.current).toBe(at + 120_000);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    // When: Exercise `act` with the prepared inputs.
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    // Then: Verify the expected result in the assertions below.
    expect(result.current).toBe(at + 180_000);
  });
  it("PLAYWRIGHT-STUDY-SESSION-51 refreshes the snapshot when the days counted since the last review increase", () => {
    // Given: A Card last reviewed at 18:00 UTC is shown one minute before 00:00 UTC.
    const lastReviewedAt = Date.UTC(2026, 6, 1, 18);
    const openedAt = Date.UTC(2026, 6, 1, 23, 59);
    const nextDayAt = Date.UTC(2026, 6, 2, 6);
    vi.useFakeTimers({ now: openedAt });
    const schedule = calculateFsrsState(null, "good", lastReviewedAt);
    const { result } = renderHook(() => useSnapshotTime("first", schedule));
    // When: Pass UTC midnight and advance to one millisecond before 12 hours since the last review.
    act(() => vi.advanceTimersByTime(nextDayAt - 1 - openedAt));
    // Then: Keep the snapshot while the counted days stay the same.
    expect(result.current).toBe(openedAt);
    // When: Reach 12 hours since the last review.
    act(() => vi.advanceTimersByTime(1));
    // Then: Refresh the snapshot as the first day is counted.
    expect(result.current).toBe(nextDayAt);
    // When: Keep the Card on screen for another day.
    act(() => vi.advanceTimersByTime(86_400_000));
    // Then: Refresh the snapshot again as the second day is counted.
    expect(result.current).toBe(nextDayAt + 86_400_000);
  });
});
