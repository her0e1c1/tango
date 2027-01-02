import { useCardsByDeckId, useInvalidCardCount } from "@/entities/card";
import type { DeckId } from "@/entities/deck";
import type { DeckFilterValues } from "@/features/deck-filter";
import { usePreferences } from "@/entities/preference";
import { useDeadlineQuery } from "@/shared/lib/useDeadlineQuery";
import { selectStudyCardsWithDeadline } from "@/entities/study-session";

export const useStudySessionStartState = (deckId: DeckId, filter: DeckFilterValues) => {
  const preferences = usePreferences();
  const unreadableCardCount = useInvalidCardCount(deckId);
  const { cards: deckCards, tags } = useCardsByDeckId(deckId);

  const { cards, waitingCardCount, nextDueAt } = useDeadlineQuery(selectStudyCardsWithDeadline, [
    deckCards,
    filter,
    preferences.study.useCardInterval,
  ]);

  return {
    maxNumberOfCardsToLearn: preferences.study.maxNumberOfCardsToLearn,
    cardsLength: cards.length,
    hasHeldCards: deckCards.length > 0,
    unreadableCardCount,
    waitingCardCount,
    nextDueAt,
    tags,
  };
};
