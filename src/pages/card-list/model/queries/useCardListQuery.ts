import { filterCardsByTags, useCardsByDeckId } from "@/entities/card";
import type { Deck } from "@/entities/deck";

import type { DeckFilterValues } from "@/features/deck-filter";

import type { CardListSortOrder } from "../store";

interface CardListQueryOptions {
  deck: Deck;
  filter: DeckFilterValues;
  sortOrder: CardListSortOrder;
}

export const useCardListQuery = ({ deck, filter, sortOrder }: CardListQueryOptions) => {
  const { cards: deckCards, tags } = useCardsByDeckId(deck.id);
  const matchingCards = filterCardsByTags(deckCards, filter);
  const cards = sortOrder === "newest" ? matchingCards.toSorted((a, b) => b.createdAt - a.createdAt) : matchingCards;
  const emptyReason =
    cards.length > 0 ? undefined : deckCards.length === 0 ? ("no-cards" as const) : ("filter-zero" as const);

  return { cards, emptyReason, tags };
};
