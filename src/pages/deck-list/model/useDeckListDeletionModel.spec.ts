import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCard, createDeck } from "@/test/factories";
import { replaceRemoteCards, replaceRemoteDecks } from "@/test/utils/entityFixtures";

import { useDeckListDeletionModel } from "./useDeckListDeletionModel";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

describe("DECK-MANAGEMENT-02 PLAYWRIGHT-DECK-FORM-04 Deck list deletion target", () => {
  const ownCard = (id: string) => createCard({ id, deckId: "deck-a", uid: "owner" });
  const otherCards = [
    createCard({ id: "foreign", deckId: "deck-a", uid: "other-owner" }),
    createCard({ id: "other", deckId: "deck-b", uid: "owner" }),
  ];

  beforeEach(() => {
    // Given: Two Decks are loaded, and the first has one Card of its owner and one of another owner.
    replaceRemoteDecks([
      createDeck({ id: "deck-a", name: "Deck A", uid: "owner" }),
      createDeck({ id: "deck-b", name: "Deck B", uid: "owner" }),
    ]);
    replaceRemoteCards([ownCard("one"), ...otherCards]);
  });

  it("targets the chosen Deck with the visible Cards held when deletion is requested", () => {
    // Given: The list is open, and another Card of the first Deck arrives afterwards.
    const { result } = renderHook(useDeckListDeletionModel);
    act(() => replaceRemoteCards([ownCard("one"), ownCard("two"), ...otherCards]));

    // When: Deletion of the first Deck is requested.
    act(() => result.current.request("deck-a"));

    // Then: The confirmation names that Deck and counts both of its owner's Cards only.
    expect(result.current.target).toEqual({ deckId: "deck-a", deckName: "Deck A", cardCount: 2 });
  });
});
