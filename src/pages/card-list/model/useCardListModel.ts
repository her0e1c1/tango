import { useNavigate } from "react-router-dom";
import { useStore } from "zustand";
import type { CardId } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import type { DeckFilterValues } from "@/features/deck-filter";
import { openedFromList, routes } from "@/shared/router";
import { changeCardSearchText } from "./actions/changeCardSearchText";
import { changeCardSortOrder } from "./actions/changeCardSortOrder";
import { copyCardAnswer } from "./actions/copyCardAnswer";
import { requestCardDeletion } from "./actions/requestCardDeletion";
import { getCardListEmptyState } from "./queries/getCardListEmptyState";
import { useCardListQuery } from "./queries/useCardListQuery";
import { cardListStore } from "./store";

interface CardListFilter {
  values: DeckFilterValues;
  saving: boolean;
  clear: () => void;
}

export function useCardListModel(deck: Deck, filter: CardListFilter) {
  const navigate = useNavigate();
  const sortOrder = useStore(cardListStore, (state) => state.sortOrder);
  const searchText = useStore(cardListStore, (state) => state.searchText);
  const deletedCardId = useStore(cardListStore, (state) => state.deletedCardId);
  const mutationPending = useStore(cardListStore, (state) => state.mutationId !== undefined);
  const { cards, tags, emptyReason } = useCardListQuery({ deck, filter: filter.values, sortOrder, searchText });
  const goToCardCreate = () => void navigate(routes.cardCreate.to(deck.id), { state: openedFromList });

  return {
    cards,
    tags,
    empty: getCardListEmptyState(emptyReason, goToCardCreate, filter.clear),
    sortOrder,
    searchText,
    deletedCardId,
    mutationPending,
    busy: mutationPending || filter.saving,
    changeSortOrder: changeCardSortOrder,
    changeSearchText: changeCardSearchText,
    requestDeletion: requestCardDeletion,
    copyAnswer: (id: CardId) => void copyCardAnswer(id),
    goToCardCreate,
    goToCardEdit: (id: CardId, shownSide?: "front" | "back") =>
      void navigate(routes.cardForm.to(id), { state: { ...openedFromList, shownSide } }),
  };
}
