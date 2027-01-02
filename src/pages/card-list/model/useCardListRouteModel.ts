import { useDeck } from "@/entities/deck";

export function useCardListRouteModel(deckId: string) {
  const deck = useDeck(deckId);
  return { deckId, deck };
}
