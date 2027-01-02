import { useDeck } from "@/entities/deck";

export function useCardCreateRouteModel(deckId: string) {
  const deck = useDeck(deckId);
  return { deckId, deck };
}
