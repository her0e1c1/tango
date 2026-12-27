import { type CardId, getCards, mustFindCardById } from "@/entities/card";
import { cardListStore } from "../store";

export function showCardAnswer(cardId: CardId): void {
  // Entity updates replace Card objects, so this reference keeps the content as it was when opened.
  cardListStore.setState({ shownCard: mustFindCardById(getCards(), cardId) });
}
