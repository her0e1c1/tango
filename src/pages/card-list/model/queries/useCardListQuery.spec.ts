import { calculateFsrsState } from "@/entities/card";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Card } from "@/entities/card";
import type { Preferences } from "@/entities/preference";
import { createCard, createDeck, createPreferences } from "@/test/factories";

import { useCardListQuery } from "./useCardListQuery";

vi.mock("@/shared/firebase", () => ({
  auth: {},
  db: {},
}));

const repository = vi.hoisted(() => ({
  cards: [] as Card[],
  preferences: null as unknown as Preferences,
}));

vi.mock("@/entities/card", async (original) => ({
  ...(await original<typeof import("@/entities/card")>()),
  useCards: () => repository.cards,
  useCardsByDeckId: () => ({ cards: repository.cards, tags: [] }),
}));

vi.mock("@/entities/preference", () => ({
  usePreferences: () => repository.preferences,
}));

describe("useCardListQuery [PLAYWRIGHT-DECK-VIEW-04 PLAYWRIGHT-CARD-LIST-02 PLAYWRIGHT-DECK-VIEW-02 PLAYWRIGHT-CARD-LIST-03 PLAYWRIGHT-DECK-VIEW-03 PLAYWRIGHT-CARD-LIST-49 PLAYWRIGHT-CARD-LIST-68]", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    repository.preferences = createPreferences({
      study: { useCardInterval: true, cardInterval: 1 },
    });
  });

  it("derives emptyReason across no-cards, filter-zero, and populated states", () => {
    // Given: Prepare `deck`, `emptyFilter` and any shared test state below.
    const deck = createDeck({ id: "deck-1" });
    const emptyFilter = {
      selectedTags: [],
      tagAndFilter: false,
    };

    repository.cards = [createCard({ id: "c-1", deckId: "deck-1" })];
    // When: Evaluate `renderHook` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(
      renderHook(() =>
        useCardListQuery({
          deck,
          filter: emptyFilter,
          sortOrder: "standard",
          searchText: "",
        })
      ).result.current.emptyReason
    ).toBeUndefined();

    repository.cards = [];
    expect(
      renderHook(() =>
        useCardListQuery({
          deck,
          filter: emptyFilter,
          sortOrder: "standard",
          searchText: "",
        })
      ).result.current.emptyReason
    ).toBe("no-cards");

    repository.cards = [createCard({ id: "c-1", deckId: "deck-1" })];
    expect(
      renderHook(() =>
        useCardListQuery({
          deck,
          filter: { ...emptyFilter, selectedTags: ["missing"] },
          sortOrder: "standard",
          searchText: "",
        })
      ).result.current.emptyReason
    ).toBe("filter-zero");
    // When: Exercise `calculateFsrsState` with the prepared inputs.
    const fsrs = { ...calculateFsrsState(null, "good", 0), dueAt: Date.now() + 100_000 };

    repository.cards = [
      createCard({
        fsrs,
        id: "c-1",
        deckId: "deck-1",
      }),
    ];
    // Then: Verify the expected result in the assertions below.
    expect(
      renderHook(() =>
        useCardListQuery({
          deck,
          filter: emptyFilter,
          sortOrder: "standard",
          searchText: "",
        })
      ).result.current.emptyReason
    ).toBeUndefined();
  });

  it("reports no-cards when the deck has no cards", () => {
    // Given: Prepare `deck`, `filter` and any shared test state below.
    repository.cards = [];
    const deck = createDeck({ id: "deck-1" });
    const filter = {
      selectedTags: [],
      tagAndFilter: false,
    };

    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() =>
      useCardListQuery({
        deck,
        filter,
        sortOrder: "standard",
        searchText: "",
      })
    );

    // Then: Verify the expected result in the assertions below.
    expect(result.current.cards).toHaveLength(0);
    expect(result.current.emptyReason).toBe("no-cards");
  });

  it("reports filter-zero when cards exist but do not match the tag filter", () => {
    // Given: Prepare `deck`, `filter` and any shared test state below.
    repository.cards = [
      createCard({
        id: "c-1",
        deckId: "deck-1",
      }),
    ];
    const deck = createDeck({ id: "deck-1" });
    const filter = {
      selectedTags: ["missing"],
      tagAndFilter: false,
    };

    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() =>
      useCardListQuery({
        deck,
        filter,
        sortOrder: "standard",
        searchText: "",
      })
    );

    // Then: Verify the expected result in the assertions below.
    expect(result.current.cards).toHaveLength(0);
    expect(result.current.emptyReason).toBe("filter-zero");
  });

  it("includes matching cards scheduled for future review", () => {
    // Given: Prepare `fsrs`, `deck`, `filter` and any shared test state below.
    const fsrs = { ...calculateFsrsState(null, "good", 0), dueAt: Date.now() + 100_000 };
    repository.cards = [
      createCard({
        fsrs,
        id: "c-1",
        deckId: "deck-1",
      }),
    ];
    const deck = createDeck({ id: "deck-1" });
    const filter = {
      selectedTags: [],
      tagAndFilter: false,
    };

    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() =>
      useCardListQuery({
        deck,
        filter,
        sortOrder: "standard",
        searchText: "",
      })
    );

    // Then: Verify the expected result in the assertions below.
    expect(result.current.cards).toHaveLength(1);
    expect(result.current.emptyReason).toBeUndefined();
  });

  it.each([
    ["front only", "PRESENT", ["present"]],
    ["back only", "予定", ["schedule"]],
    ["both sides, once each", "to", ["present", "schedule"]],
    ["surrounding spaces, including full-width ones", " \u3000present ", ["present"]],
    ["a phrase with a space", "to show", ["present"]],
    ["words that are apart", "show present", []],
    ["pattern characters as plain text", ".*", ["symbols"]],
    ["spaces only", "   ", ["present", "schedule", "symbols"]],
  ])("finds Cards by %s", (_, searchText, expected) => {
    // Given: Three Cards differ on their fronts and backs.
    repository.cards = [
      createCard({ id: "present", frontText: "Present", backText: "to show" }),
      createCard({ id: "schedule", frontText: "To schedule", backText: "予定を決める" }),
      createCard({ id: "symbols", frontText: "Regex", backText: "a.*b" }),
    ];
    const deck = createDeck({ id: "deck-1" });
    const filter = { selectedTags: [], tagAndFilter: false };

    // When: The list is searched.
    const { result } = renderHook(() => useCardListQuery({ deck, filter, sortOrder: "standard", searchText }));

    // Then: Only matching Cards remain, in the list order.
    expect(result.current.cards.map(({ id }) => id)).toEqual(expected);
  });

  it("searches within the tag filter and keeps the newest order", () => {
    // Given: Three Cards contain the word, and one of them lacks the selected tag.
    repository.cards = [
      createCard({ id: "old", frontText: "word 1", tags: ["kept"], createdAt: 1 }),
      createCard({ id: "new", frontText: "word 2", tags: ["kept"], createdAt: 2 }),
      createCard({ id: "other", frontText: "word 3", tags: [], createdAt: 3 }),
    ];
    const deck = createDeck({ id: "deck-1" });
    const search = (searchText: string, selectedTags = ["kept"]) =>
      renderHook(() =>
        useCardListQuery({ deck, filter: { selectedTags, tagAndFilter: false }, sortOrder: "newest", searchText })
      ).result.current;

    // When: A word on every Card is searched.
    // Then: The tagged Cards remain, newest first.
    expect(search("word").cards.map(({ id }) => id)).toEqual(["new", "old"]);
    // When: The search matches only a Card outside the tag filter.
    // Then: The search is the reason for the empty list.
    expect(search("word 3").emptyReason).toBe("search-zero");
    // When: The tag filter alone already leaves no Cards.
    // Then: The filter stays the reason.
    expect(search("word", ["missing"]).emptyReason).toBe("filter-zero");
  });
});
