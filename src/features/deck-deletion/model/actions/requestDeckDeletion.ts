import { filterCardsByDeckId, type Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import { showToast } from "@/shared/ui/toast";
import type { DeckDeletionTarget } from "../types";

export function requestDeckDeletion(
  id: Deck["id"],
  {
    pending,
    decks,
    cards,
    setTarget,
  }: {
    pending: boolean;
    decks: Deck[];
    cards: Card[];
    setTarget: (target: DeckDeletionTarget) => void;
  }
): void {
  if (pending) return;
  const deck = decks.find((candidate) => candidate.id === id);
  if (deck === undefined) {
    // An open editor outlives its Deck in the loaded data, for example after a deletion on another device.
    showToast({ messageKey: "deckDeletion.toast.unavailable", tone: "error" });
    return;
  }
  setTarget({ deck, cardCount: filterCardsByDeckId(cards, id).length });
}
