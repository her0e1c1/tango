import { type Card, filterCardsByTags, useCardsByDeckId } from "@/entities/card";
import type { Deck } from "@/entities/deck";

import type { DeckFilterValues } from "@/features/deck-filter";

import type { CardListSortOrder } from "../store";

interface CardListQueryOptions {
  deck: Deck;
  filter: DeckFilterValues;
  sortOrder: CardListSortOrder;
  searchText: string;
}

function searchCards(cards: Card[], searchText: string) {
  const phrase = searchText.trim().toLowerCase();
  return cards.filter(
    ({ frontText, backText }) => frontText.toLowerCase().includes(phrase) || backText.toLowerCase().includes(phrase)
  );
}

// Each list narrows the one before it, so the first empty list is the reason.
function getEmptyReason(
  deckCards: Card[],
  taggedCards: Card[],
  cards: Card[]
): "no-cards" | "filter-zero" | "search-zero" | undefined {
  if (deckCards.length === 0) return "no-cards";
  if (taggedCards.length === 0) return "filter-zero";
  if (cards.length === 0) return "search-zero";
  return undefined;
}

export const useCardListQuery = ({ deck, filter, sortOrder, searchText }: CardListQueryOptions) => {
  const { cards: deckCards, tags } = useCardsByDeckId(deck.id);
  const taggedCards = filterCardsByTags(deckCards, filter);
  const matchingCards = searchCards(taggedCards, searchText);
  const cards = sortOrder === "newest" ? matchingCards.toSorted((a, b) => b.createdAt - a.createdAt) : matchingCards;

  return { cards, emptyReason: getEmptyReason(deckCards, taggedCards, cards), tags };
};
