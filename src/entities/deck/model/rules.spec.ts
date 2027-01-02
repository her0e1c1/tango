import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

import { createDeck } from "@/test/factories";
import {
  CATEGORY,
  getCardFilter,
  getCategory,
  getCategoryOptions,
  getStudyFilter,
  isDeckTagSelectionMatching,
  isHighlightLanguage,
  mustFindDeckById,
} from "./rules";

describe("PLAYWRIGHT-CARD-CREATE-05 PLAYWRIGHT-CARD-EDIT-04 category", () => {
  it("defines supported categories including application categories and major languages", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Observe the prepared result through the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(CATEGORY).toContain("raw");
    expect(CATEGORY).toContain("math");
    expect(CATEGORY).toContain("python");
    expect(CATEGORY).toContain("typescript");
    expect(CATEGORY).toContain("javascript");
    expect(CATEGORY).toContain("go");
    expect(CATEGORY).toContain("shell");
  });

  // Each row names a language first, then its aliases.
  it.each([
    ["csharp", "cs"],
    ["go", "golang"],
    ["javascript", "js"],
    ["markdown", "md"],
    ["python", "py"],
    ["ruby", "rb"],
    ["shell", "sh", "bash"],
    ["typescript", "ts"],
    ["yaml", "yml"],
    ["haskell", "hs"],
  ])("PLAYWRIGHT-DECK-EDIT-51 offers %s once while its aliases keep working", (language, ...aliases) => {
    // Given: A language and its aliases, each of which a saved Deck may hold.
    for (const saved of [language, ...aliases]) {
      // When: The display formats are listed for a Deck that holds this name.
      const options = getCategoryOptions(saved);

      // Then: The language is listed once, under the saved name, in its usual place.
      expect(options.filter((option) => [language, ...aliases].includes(option))).toEqual([saved]);
      expect(options.indexOf(saved)).toBe(CATEGORY.indexOf(language));
      expect(options).toHaveLength(CATEGORY.length);
      // Then: The saved name and a Card tag with it still select code highlighting.
      expect(isHighlightLanguage(saved)).toBe(true);
      expect(getCategory("raw", [saved])).toBe(saved);
    }
  });

  it.each(["", "math", "unknown"])("offers the standard display formats for a Deck saved with '%s'", (saved) => {
    // Given: A saved value that is not a language alias.
    // When: The display formats are listed.
    // Then: The list is the one that a new Deck offers.
    expect(getCategoryOptions(saved)).toEqual(CATEGORY);
  });

  it("identifies code languages correctly", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `isHighlightLanguage` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(isHighlightLanguage("ts")).toBe(true);
    expect(isHighlightLanguage("python")).toBe(true);
    expect(isHighlightLanguage("raw")).toBe(false);
    expect(isHighlightLanguage("math")).toBe(false);
    expect(isHighlightLanguage("unknown")).toBe(false);
  });

  it("treats an empty Deck category as plain text", () => {
    // Given: Prepare `deck` and any shared test state below.
    const deck = createDeck({ category: "" });

    // When: Evaluate `getCategory` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getCategory(deck.category, [])).toBe("");
    expect(isHighlightLanguage(deck.category)).toBe(false);
  });

  it("uses the first supported tag as the effective category", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `getCategory` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getCategory("markdown", ["unknown", "math", "python"])).toBe("math");
  });

  it("accepts language aliases for tag resolution", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `isHighlightLanguage` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(isHighlightLanguage("ts")).toBe(true);
    expect(getCategory("markdown", ["ts"])).toBe("ts");
  });

  it("falls back to the deck category when no supported tag exists", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `getCategory` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getCategory("markdown", ["unknown"])).toBe("markdown");
  });
});

describe("mustFindDeckById", () => {
  it("returns the deck matching the specified id", () => {
    // Given: Prepare `target` and any shared test state below.
    const target = createDeck({ id: "target" });

    // When: Evaluate `mustFindDeckById` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(mustFindDeckById([createDeck({ id: "other" }), target], target.id)).toBe(target);
  });

  it("throws when no deck matches the specified id", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `mustFindDeckById` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() => mustFindDeckById([], "missing")).toThrow("Deck not found: missing");
  });
});

describe("PLAYWRIGHT-DECK-VIEW-05 PLAYWRIGHT-DECK-VIEW-05 PLAYWRIGHT-DECK-VIEW-05 isDeckTagSelectionMatching", () => {
  it.each([
    { mode: "AND", tagAndFilter: true },
    { mode: "OR", tagAndFilter: false },
  ])("accepts tagged and untagged Cards with no selected tags in $mode mode", ({ tagAndFilter }) => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `isDeckTagSelectionMatching` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(isDeckTagSelectionMatching(["x"], [], tagAndFilter)).toBe(true);
    expect(isDeckTagSelectionMatching([], [], tagAndFilter)).toBe(true);
  });

  it.each([
    { mode: "AND", tagAndFilter: true, expected: [false, false, true, false] },
    { mode: "OR", tagAndFilter: false, expected: [true, true, true, false] },
  ])("matches all four tag combinations in $mode mode", ({ tagAndFilter, expected }) => {
    // Given: Prepare `candidates`, `selectedTags`, `originalCandidates` and any shared test state below.
    const candidates = [["x"], ["y"], ["x", "y"], []];
    const selectedTags = ["x", "y"];
    const originalCandidates = structuredClone(candidates);

    // When: Evaluate `isDeckTagSelectionMatching` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(candidates.map((tags) => isDeckTagSelectionMatching(tags, selectedTags, tagAndFilter))).toEqual(expected);
    expect(candidates).toEqual(originalCandidates);
    expect(selectedTags).toEqual(["x", "y"]);
  });
});

describe("PLAYWRIGHT-DECK-VIEW-04 PLAYWRIGHT-DECK-VIEW-04 PLAYWRIGHT-STUDY-SESSION-START-04 Deck filter selection", () => {
  it("returns each saved filter independently without changing the Deck", () => {
    // Given: Prepare `deck`, `originalDeck` and any shared test state below.
    const deck = createDeck({
      cardFilter: { selectedTags: ["browse-x", "browse-y"], tagAndFilter: true },
      studyFilter: { selectedTags: ["study"], tagAndFilter: false },
    });
    const originalDeck = structuredClone(deck);

    // When: Evaluate `getCardFilter` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getCardFilter(deck)).toEqual({ selectedTags: ["browse-x", "browse-y"], tagAndFilter: true });
    expect(getStudyFilter(deck)).toEqual({ selectedTags: ["study"], tagAndFilter: false });
    expect(deck).toEqual(originalDeck);
  });

  it("defaults an absent browsing filter to an empty OR filter despite saved study conditions", () => {
    // Given: Prepare `deck`, `originalDeck` and any shared test state below.
    const deck = createDeck({
      cardFilter: undefined,
      studyFilter: { selectedTags: ["study"], tagAndFilter: true },
    });
    const originalDeck = structuredClone(deck);

    // When: Evaluate `getCardFilter` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getCardFilter(deck)).toEqual({ selectedTags: [], tagAndFilter: false });
    expect(deck).toEqual(originalDeck);
  });

  it("defaults an absent study filter to an empty OR filter despite saved browsing conditions", () => {
    // Given: Prepare `deck`, `originalDeck` and any shared test state below.
    const deck = createDeck({
      cardFilter: { selectedTags: ["browse"], tagAndFilter: true },
      studyFilter: undefined,
    });
    const originalDeck = structuredClone(deck);

    // When: Evaluate `getStudyFilter` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(getStudyFilter(deck)).toEqual({ selectedTags: [], tagAndFilter: false });
    expect(deck).toEqual(originalDeck);
  });
});
