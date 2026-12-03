import { useStore } from "zustand";
import type { Deck } from "@/entities/deck";
import { closeCardAnswer } from "./actions/closeCardAnswer";
import { showCardAnswer } from "./actions/showCardAnswer";
import { useCardAnswerQuery } from "./queries/useCardAnswerQuery";
import { cardListStore } from "./store";

export function useCardAnswerModel(deck: Deck) {
  const shownCard = useStore(cardListStore, (state) => state.shownCard);
  const answer = useCardAnswerQuery(deck, shownCard);

  return { answer, show: showCardAnswer, close: closeCardAnswer };
}
