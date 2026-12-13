import { useDeck } from "@/entities/deck";

export function useStudySessionRouteModel(deckId: string | undefined) {
  if (deckId == null) throw new Error("invalid deck id");
  return useDeck(deckId);
}
