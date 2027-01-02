import { useDeck } from "@/entities/deck";

export function useStudySessionStartRouteModel(deckId: string) {
  const deck = useDeck(deckId);
  return { deckId, deck };
}
