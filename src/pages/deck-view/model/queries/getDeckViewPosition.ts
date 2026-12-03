import type { Card, CardId } from "@/entities/card";

export function getDeckViewPosition<T extends Card>(
  cards: readonly T[],
  { cardId, showBackText }: { cardId: CardId | undefined; showBackText: boolean }
) {
  const index = Math.max(
    0,
    cards.findIndex((candidate) => candidate.id === cardId)
  );
  const card = cards[index];
  // A back side opened for a Card that left the collection must not carry over to the one shown instead.
  return { index, card, showBackText: showBackText && card !== undefined && card.id === cardId };
}
