import { useNavigate } from "react-router-dom";
import { useStore } from "zustand";
import type { CardId } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import type { DeckFilterValues } from "@/features/deck-filter";
import { routes } from "@/shared/router";
import { changeCardSortOrder } from "./actions/changeCardSortOrder";
import { requestCardDeletion } from "./actions/requestCardDeletion";
import { getCardListEmptyState } from "./queries/getCardListEmptyState";
import { isCardListBusy } from "./queries/isCardListBusy";
import { isCardMutationPending } from "./queries/isCardMutationPending";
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
  const mutationPending = useStore(cardListStore, isCardMutationPending);
  const { cards, tags, emptyReason } = useCardListQuery({ deck, filter: filter.values, sortOrder });
  const goToCardCreate = () => void navigate(routes.cardCreate.to(deck.id));

  return {
    cards,
    tags,
    empty: getCardListEmptyState(emptyReason, goToCardCreate, filter.clear),
    sortOrder,
    mutationPending,
    busy: isCardListBusy(mutationPending, filter.saving),
    changeSortOrder: changeCardSortOrder,
    requestDeletion: requestCardDeletion,
    goToCardCreate,
    goToCardEdit: (id: CardId) => void navigate(routes.cardForm.to(id)),
  };
}
