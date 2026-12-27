import { useNavigate } from "react-router-dom";
import { useStore } from "zustand";
import { type Card, type CardId, useSnapshotTime } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import { routes } from "@/shared/router";
import { closeCardAnswer } from "./actions/closeCardAnswer";
import { showCardAnswer } from "./actions/showCardAnswer";
import type { CardReturn } from "./cardReturn";
import { getCardPosition } from "./queries/getCardPosition";
import { getCardStudyState } from "./queries/getCardStudyState";
import { useCardAnswerQuery } from "./queries/useCardAnswerQuery";
import { cardListStore } from "./store";

export function useCardAnswerModel(deck: Deck, cards: readonly Card[]) {
  const navigate = useNavigate();
  const shownCard = useStore(cardListStore, (state) => state.shownCard);
  const sortOrder = useStore(cardListStore, (state) => state.sortOrder);
  const answer = useCardAnswerQuery(deck, shownCard);

  const position = getCardPosition(cards, shownCard?.id);
  const at = useSnapshotTime(shownCard?.id, shownCard?.fsrs ?? null);
  const studyState = getCardStudyState(shownCard?.fsrs, at);

  const goToEdit = (id: CardId) =>
    void navigate(routes.cardForm.to(id), { state: { shownCardId: id, sortOrder } satisfies CardReturn });

  return { answer, position, studyState, goToEdit, show: showCardAnswer, close: closeCardAnswer };
}
