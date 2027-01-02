import { useEffect, useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";

import { useDeck, useDecks } from "@/entities/deck/@x/card";
import { getNameCollator } from "@/shared/lib/intlFormat";
import { getTimeToNextElapsedDay } from "./fsrs";
import { listVisibleCards } from "./rules";
import { cardStore } from "./store";
import type { Card, CardId, FsrsState } from "./types";

export const useInvalidCardIds = (): readonly CardId[] =>
  useStore(
    cardStore,
    useShallow((state) =>
      [...state.invalidCards.keys()].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))
    )
  );

export const useInvalidCardCount = (deckId: string): number => {
  const uid = useDeck(deckId)?.uid;
  return useStore(
    cardStore,
    (state) => [...state.invalidCards.values()].filter((scope) => scope?.deckId === deckId && scope.uid === uid).length
  );
};

export const useCards = (): Card[] => {
  const cardsById = useStore(cardStore, (state) => state.cardsById);
  const decks = useDecks();
  return listVisibleCards(cardsById, decks);
};

export const useCard = (id: CardId | undefined): Card | undefined => {
  const card = useStore(cardStore, (state) =>
    id !== undefined && Object.hasOwn(state.cardsById, id) ? state.cardsById[id] : undefined
  );
  const deck = useDeck(card?.deckId);
  return card && deck?.uid === card.uid ? card : undefined;
};

// Preserve Study's existing empty-cache heuristic while its Card data is scoped to one Deck.
export const useHasCards = (): boolean => {
  const decks = useDecks();
  return useStore(cardStore, (state) =>
    decks.some((deck) => state.cardIdsByDeckId.get(deck.id)?.some((id) => state.cardsById[id]?.uid === deck.uid))
  );
};

export const useCardsByDeckId = (deckId: string): { cards: Card[]; tags: string[] } => {
  const { i18n } = useTranslation();
  const uid = useDeck(deckId)?.uid;
  const cards = useStore(
    cardStore,
    useShallow((state) =>
      (state.cardIdsByDeckId.get(deckId) ?? [])
        .map((id) => state.cardsById[id])
        .filter((card): card is Card => card !== undefined && card.uid === uid)
    )
  );
  return {
    cards,
    tags: [...new Set(cards.flatMap((card) => card.tags))].sort(getNameCollator(i18n.language).compare),
  };
};

// Holds the reference time for schedule-dependent displays so they do not change on every render.
export function useSnapshotTime(cardId: string | undefined, schedule: FsrsState | null): number {
  // Firestore snapshots can replace schedule objects without changing their values.
  const scheduleKey = JSON.stringify(schedule);
  const [at, setAt] = useState(() => Date.now());
  useLayoutEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setAt(Date.now());
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [cardId, scheduleKey]);
  // A rating counts the days since the last review, so a time from before that count increases would preview a
  // different interval than a rating saved after it.
  const lastReviewedAt = schedule?.lastReviewedAt;
  useEffect(() => {
    if (lastReviewedAt === undefined) return;
    const timer = setTimeout(() => setAt(Date.now()), getTimeToNextElapsedDay(lastReviewedAt, at));
    return () => clearTimeout(timer);
  }, [at, lastReviewedAt]);
  return at;
}
