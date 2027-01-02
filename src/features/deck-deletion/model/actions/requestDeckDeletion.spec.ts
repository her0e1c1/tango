import { beforeEach, describe, expect, it, vi } from "vitest";
import { showToast } from "@/shared/ui/toast";
import { createCard, createDeck } from "@/test/factories";
import { requestDeckDeletion } from "./requestDeckDeletion";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/shared/ui/toast", () => ({ showToast: vi.fn() }));

describe("PLAYWRIGHT-DECK-EDIT-52 PLAYWRIGHT-DECK-FORM-04 Deck deletion request", () => {
  const deck = createDeck({ id: "deck" });
  const cards = [createCard({ id: "one", deckId: "deck" }), createCard({ id: "other", deckId: "other-deck" })];
  const setTarget = vi.fn();

  beforeEach(() => {
    // Given: No earlier request or notification exists.
    vi.resetAllMocks();
  });

  it("asks to confirm an available Deck with the number of its Cards", () => {
    // Given: The Deck and one of its Cards are loaded.
    // When: Its deletion is requested.
    requestDeckDeletion("deck", { pending: false, decks: [deck], cards, setTarget });

    // Then: The confirmation targets that Deck and counts only its Cards.
    expect(setTarget).toHaveBeenCalledExactlyOnceWith({ deck, cardCount: 1 });
    expect(showToast).not.toHaveBeenCalled();
  });

  it("explains that a Deck missing from the loaded data cannot be deleted", () => {
    // Given: Only another Deck is loaded.
    const decks = [createDeck({ id: "other-deck" })];

    // When: Deletion of the missing Deck is requested.
    requestDeckDeletion("deck", { pending: false, decks, cards, setTarget });

    // Then: No confirmation opens, and the message names the reason.
    expect(setTarget).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledExactlyOnceWith({ messageKey: "deckDeletion.toast.unavailable", tone: "error" });
  });
});
