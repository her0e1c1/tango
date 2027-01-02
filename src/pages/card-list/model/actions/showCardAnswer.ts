import { type CardId, findCardById } from "@/entities/card";
import { cardListStore } from "../store";

export function showCardAnswer(cardId: CardId): void {
  const shownCard = findCardById(cardId);
  // Entity updates replace Card objects, so this reference keeps the content as it was when opened.
  if (shownCard !== undefined) cardListStore.setState({ shownCard });
}
