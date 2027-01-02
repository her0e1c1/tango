import { describe, expect, it } from "vitest";

import { createCard } from "@/test/factories";
import {
  filterCardsByDeckId,
  filterCardsByTags,
  getCardContentValidationErrors,
  listVisibleCards,
  mustFindCardById,
} from "./rules";

describe("PLAYWRIGHT-IMPORT-03 PLAYWRIGHT-IMPORT-11 PLAYWRIGHT-DECK-IMPORT-13 getCardContentValidationErrors", () => {
  it("returns field errors from the Card content schema", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `getCardContentValidationErrors` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getCardContentValidationErrors({ frontText: " ", backText: "\n", tags: [], uniqueKey: "\t" })).toEqual({
      frontText: { field: "frontText", reason: "required" },
      backText: { field: "backText", reason: "required" },
      uniqueKey: { field: "uniqueKey", reason: "required" },
    });
  });

  it("returns no errors for valid Card content", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `getCardContentValidationErrors` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(
      getCardContentValidationErrors({ frontText: "front", backText: "back", tags: [], uniqueKey: "key" })
    ).toEqual({});
  });
});

describe("PLAYWRIGHT-DECK-VIEW-04 PLAYWRIGHT-DECK-VIEW-04 PLAYWRIGHT-CARD-LIST-02 PLAYWRIGHT-DECK-VIEW-02 filterCardsByDeckId", () => {
  it("returns cards matching the specified deckId", () => {
    // Given: Prepare `card1`, `card2`, `card3` and any shared test state below.
    const card1 = createCard({ id: "card-1", deckId: "deck-a" });
    const card2 = createCard({ id: "card-2", deckId: "deck-b" });
    const card3 = createCard({ id: "card-3", deckId: "deck-a" });

    const cards = [card1, card2, card3];
    const originalCards = structuredClone(cards);

    // When: Evaluate `filterCardsByDeckId` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(filterCardsByDeckId(cards, "deck-a")).toEqual([card1, card3]);
    expect(cards).toEqual(originalCards);
  });

  it("returns no cards for a Deck without Cards even when another Deck has Cards", () => {
    // Given: Prepare `cards`, `originalCards` and any shared test state below.
    const cards = [createCard({ id: "other-card", deckId: "other-deck" })];
    const originalCards = structuredClone(cards);

    // When: Evaluate `filterCardsByDeckId` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(filterCardsByDeckId(cards, "empty-deck")).toEqual([]);
    expect(cards).toEqual(originalCards);
  });
});

describe("PLAYWRIGHT-DECK-LIST-28 PLAYWRIGHT-CARD-LIST-42 listVisibleCards", () => {
  it("lists the Cards of available Decks with the same owner in numeric ID order", () => {
    // Given: Two loaded Decks, a Card without a loaded Deck, and a Card whose owner differs from its Deck's owner.
    const decks = [
      { id: "deck-a", uid: "owner" },
      { id: "deck-b", uid: "other-owner" },
    ];
    const cards = [
      createCard({ id: "card-10", deckId: "deck-a", uid: "owner" }),
      createCard({ id: "card-2", deckId: "deck-b", uid: "other-owner" }),
      createCard({ id: "card-1", deckId: "deck-a", uid: "owner" }),
      createCard({ id: "orphan", deckId: "missing-deck", uid: "owner" }),
      createCard({ id: "foreign", deckId: "deck-b", uid: "owner" }),
    ];

    // When: The visible Cards are listed.
    const visible = listVisibleCards(Object.fromEntries(cards.map((card) => [card.id, card])), decks);

    // Then: Only Cards with a loaded Deck of the same owner remain, and their numbers set the order.
    expect(visible.map((card) => card.id)).toEqual(["card-1", "card-2", "card-10"]);
  });
});

describe("PLAYWRIGHT-CARD-LIST-03 PLAYWRIGHT-DECK-VIEW-03 PLAYWRIGHT-CARD-LIST-49 PLAYWRIGHT-DECK-VIEW-05 PLAYWRIGHT-DECK-VIEW-05 PLAYWRIGHT-DECK-VIEW-05 filterCardsByTags", () => {
  it.each([
    { mode: "AND", tagAndFilter: true, expectedIds: ["both"] },
    { mode: "OR", tagAndFilter: false, expectedIds: ["x-only", "y-only", "both"] },
  ])("selects each matching Card exactly once in $mode mode", ({ tagAndFilter, expectedIds }) => {
    // Given: Prepare `cards`, `filter`, `originalCards` and any shared test state below.
    const cards = [
      createCard({ id: "x-only", tags: ["x"] }),
      createCard({ id: "y-only", tags: ["y"] }),
      createCard({ id: "both", tags: ["x", "y"] }),
      createCard({ id: "neither", tags: [] }),
    ];
    const filter = { selectedTags: ["x", "y"], tagAndFilter };
    const originalCards = structuredClone(cards);
    const originalFilter = structuredClone(filter);

    // When: Evaluate `filterCardsByTags` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(filterCardsByTags(cards, filter).map((card) => card.id)).toEqual(expectedIds);
    expect(cards).toEqual(originalCards);
    expect(filter).toEqual(originalFilter);
  });

  it.each([
    { mode: "AND", tagAndFilter: true },
    { mode: "OR", tagAndFilter: false },
  ])("keeps tagged and untagged Cards when no tags are selected in $mode mode", ({ tagAndFilter }) => {
    // Given: Prepare `cards`, `filter`, `originalCards` and any shared test state below.
    const cards = [createCard({ id: "tagged", tags: ["x"] }), createCard({ id: "untagged", tags: [] })];
    const filter = { selectedTags: [], tagAndFilter };
    const originalCards = structuredClone(cards);
    const originalFilter = structuredClone(filter);

    // When: Evaluate `filterCardsByTags` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(filterCardsByTags(cards, filter)).toEqual(cards);
    expect(cards).toEqual(originalCards);
    expect(filter).toEqual(originalFilter);
  });

  it("returns no Cards when none have all selected tags without changing the Cards or filter", () => {
    // Given: Prepare `cards`, `filter`, `originalCards` and any shared test state below.
    const cards = [createCard({ id: "x-only", tags: ["x"] }), createCard({ id: "y-only", tags: ["y"] })];
    const filter = { selectedTags: ["x", "y"], tagAndFilter: true };
    const originalCards = structuredClone(cards);
    const originalFilter = structuredClone(filter);

    // When: Evaluate `filterCardsByTags` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(filterCardsByTags(cards, filter)).toEqual([]);
    expect(cards).toEqual(originalCards);
    expect(filter).toEqual(originalFilter);
  });
});

describe("mustFindCardById", () => {
  it("returns the card matching the specified id", () => {
    // Given: Prepare `target` and any shared test state below.
    const target = createCard({ id: "target" });

    // When: Evaluate `mustFindCardById` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(mustFindCardById([createCard({ id: "other" }), target], target.id)).toBe(target);
  });

  it("throws when no card matches the specified id", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `mustFindCardById` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() => mustFindCardById([], "missing")).toThrow("Card not found: missing");
  });
});
