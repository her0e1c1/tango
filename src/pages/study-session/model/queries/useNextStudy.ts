import { type Card, useCardsByDeckId } from "@/entities/card";
import { type CardFilter, type Deck, getStudyFilter } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { countReviewCards, selectStudyCards } from "@/entities/study-session";
import { useDeadlineQuery } from "@/shared/lib/useDeadlineQuery";

/** What the Deck offers after a session: review counts, unscheduled eligible Cards, or nothing. */
type NextStudy =
  | { status: "review"; due: number; new: number }
  | { status: "study" }
  | { status: "done"; nextDueAt: number | undefined };

function getNextStudy(
  cards: Card[],
  filter: CardFilter,
  useCardInterval: boolean,
  now: number
): { next: NextStudy; nextDueAt: number | undefined } {
  if (!useCardInterval) {
    const hasCards = selectStudyCards(cards, filter, false, now).length > 0;
    return { next: hasCards ? { status: "study" } : { status: "done", nextDueAt: undefined }, nextDueAt: undefined };
  }
  // Use the Deck List's counts so both screens agree on what remains.
  const { due, new: newCount, nextDueAt } = countReviewCards(cards, filter, now);
  return {
    next: due + newCount > 0 ? { status: "review", due, new: newCount } : { status: "done", nextDueAt },
    nextDueAt,
  };
}

export function useNextStudy(deck: Deck): NextStudy {
  const { cards } = useCardsByDeckId(deck.id);
  const { study } = usePreferences();
  return useDeadlineQuery(getNextStudy, [cards, getStudyFilter(deck), study.useCardInterval]).next;
}
