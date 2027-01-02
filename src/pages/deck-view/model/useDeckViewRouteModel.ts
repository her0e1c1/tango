import { useAuth } from "@/entities/auth";
import { useDeck } from "@/entities/deck";

export function useDeckViewRouteModel(deckId: string) {
  const deck = useDeck(deckId);
  const { uid } = useAuth();
  return { deck, ownerKey: JSON.stringify([uid, deckId]) };
}
