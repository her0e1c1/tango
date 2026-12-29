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

function getEmptyReason(deckCards: Card[], taggedCards: Card[], cards: Card[]) {
  if (cards.length > 0) return;
  if (deckCards.length === 0) return "no-cards";
  return taggedCards.length === 0 ? "filter-zero" : "search-zero";
}

export const useCardListQuery = ({ deck, filter, sortOrder, searchText }: CardListQueryOptions) => {
  const { cards: deckCards, tags } = useCardsByDeckId(deck.id);
  const taggedCards = filterCardsByTags(deckCards, filter);
  const matchingCards = searchCards(taggedCards, searchText);
  const cards = sortOrder === "newest" ? matchingCards.toSorted((a, b) => b.createdAt - a.createdAt) : matchingCards;

  return { cards, emptyReason: getEmptyReason(deckCards, taggedCards, cards), tags };
};
