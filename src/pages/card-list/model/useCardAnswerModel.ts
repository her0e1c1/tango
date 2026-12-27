import { useStore } from "zustand";
import { type Card, useSnapshotTime } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import { closeCardAnswer } from "./actions/closeCardAnswer";
import { showCardAnswer } from "./actions/showCardAnswer";
import { getCardPosition } from "./queries/getCardPosition";
import { getCardStudyState } from "./queries/getCardStudyState";
import { useCardAnswerQuery } from "./queries/useCardAnswerQuery";
import { cardListStore } from "./store";

export function useCardAnswerModel(deck: Deck, cards: readonly Card[]) {
  const shownCard = useStore(cardListStore, (state) => state.shownCard);
  const answer = useCardAnswerQuery(deck, shownCard);

  const position = getCardPosition(cards, shownCard?.id);
  const at = useSnapshotTime(shownCard?.id, shownCard?.fsrs ?? null);
  const studyState = getCardStudyState(shownCard?.fsrs, at);

  return { answer, position, studyState, show: showCardAnswer, close: closeCardAnswer };
}
