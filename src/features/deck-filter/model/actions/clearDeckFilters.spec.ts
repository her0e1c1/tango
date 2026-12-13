import { describe, expect, it, vi } from "vitest";

import { createDeck } from "@/test/factories";
import { replaceRemoteDecks } from "@/test/utils/entityFixtures";

import type { DeckFilterScope } from "../types";
import { clearDeckFilters } from "./clearDeckFilters";

type EditDeck = typeof import("@/entities/deck").editDeck;

const editDeckCalls = vi.hoisted(() => [] as Parameters<EditDeck>[]);

vi.mock("@/entities/auth", () => ({ getAuthUid: () => "user-id" }));
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/entities/deck", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/entities/deck")>();
  return {
    ...actual,
    editDeck: (...args: Parameters<EditDeck>) => {
      editDeckCalls.push(args);
      return Promise.resolve();
    },
  };
});

describe("clearDeckFilters [CARD-LIST-ACTIONS-01]", () => {
  it.each<{ scope: DeckFilterScope; saved: object }>([
    { scope: "study", saved: { studyFilter: { selectedTags: [], tagAndFilter: true } } },
    { scope: "card", saved: { cardFilter: { selectedTags: [], tagAndFilter: false } } },
  ])("clears selected tags in the $scope filter", async ({ scope, saved }) => {
    // Given: an owned Deck whose filter in this scope selects two tags with All
    const deck = createDeck({ id: `clear-${scope}` });
    replaceRemoteDecks([deck]);
    editDeckCalls.length = 0;

    // When: the filters are cleared
    clearDeckFilters({
      scope,
      uid: deck.uid,
      deckId: deck.id,
      draft: { selectedTags: ["tag1", "tag2"], tagAndFilter: true },
    });

    // Then: the cleared filter is saved for that scope
    await vi.waitFor(() => expect(editDeckCalls).toEqual([[deck.uid, { id: deck.id, ...saved }]]));
  });
});
