import { getCards, type CardId, mustFindCardById } from "@/entities/card";
import { cardListStore } from "../store";

export function showCardAnswer(cardId: CardId): void {
  const card = mustFindCardById(getCards(), cardId);
  cardListStore.setState({
    shownCard: { id: card.id, frontText: card.frontText, backText: card.backText, tags: [...card.tags] },
  });
}
