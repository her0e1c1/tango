import { useCard } from "@/entities/card";

export function useCardEditRouteModel(cardId: string) {
  const card = useCard(cardId);
  return { cardId, card };
}
