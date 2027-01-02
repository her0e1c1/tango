import { useOpeningDeck } from "./useOpeningDeck";

export function useDeckEditRouteModel(deckId: string) {
  const openingDeck = useOpeningDeck(deckId);
  return { deckId, openingDeck };
}
