import { getPreferences, toggleViewMode } from "@/entities/preference";
import type { Card } from "@/entities/card";
import { getDeckViewPosition } from "../queries/getDeckViewPosition";
import { deckViewStore } from "../store";

export function flipCard(cards: readonly Card[]): void {
  const { card, showBackText } = getDeckViewPosition(cards, deckViewStore.getState());
  if (card === undefined) return;
  if (!showBackText && getPreferences().controls.viewMode) {
    toggleViewMode();
    return;
  }
  deckViewStore.setState({ cardId: card.id, showBackText: !showBackText });
}
