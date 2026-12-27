import { useStore } from "zustand";
import type { Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import { closeCardAnswer } from "./actions/closeCardAnswer";
import { showCardAnswer } from "./actions/showCardAnswer";
import { getCardPosition } from "./queries/getCardPosition";
import { useCardAnswerQuery } from "./queries/useCardAnswerQuery";
import { cardListStore } from "./store";

export function useCardAnswerModel(deck: Deck, cards: readonly Card[]) {
  const shownCard = useStore(cardListStore, (state) => state.shownCard);
  const answer = useCardAnswerQuery(deck, shownCard);

  const position = getCardPosition(cards, shownCard?.id);

  return { answer, position, show: showCardAnswer, close: closeCardAnswer };
}
