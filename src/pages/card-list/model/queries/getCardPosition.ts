import type { Card, CardId } from "@/entities/card";

/** Locates an open Card in the displayed list. A Card that has left the list has no position. */
export function getCardPosition(cards: readonly Pick<Card, "id">[], cardId: CardId | undefined) {
  const index = cards.findIndex((card) => card.id === cardId);
  if (index === -1) return;
  return { current: index + 1, total: cards.length, previousId: cards[index - 1]?.id, nextId: cards[index + 1]?.id };
}
