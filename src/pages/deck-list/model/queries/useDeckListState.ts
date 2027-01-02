import { useAuth } from "@/entities/auth";
import { useCards } from "@/entities/card";
import { compareActiveDecks } from "./compareActiveDecks";
import { groupDecksByStudyStatus } from "./groupDecksByStudyStatus";
import { useTranslation } from "react-i18next";
import { useStore } from "zustand";

import type { Card } from "@/entities/card";
import { getStudyFilter, type Deck, type DeckId, useDecks } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { countReviewCards, type StudySession, useStudySessions } from "@/entities/study-session";
import { getNameCollator } from "@/shared/lib/intlFormat";
import { useDeadlineQuery } from "@/shared/lib/useDeadlineQuery";

import { deckListStore, type DeckListBootstrapStatus } from "../store";

export type DeckListEmptyReason = "checking" | "error" | "confirmed-empty";

interface DeriveDeckListEmptyReasonOptions {
  rawCount: number;
  loadSample: boolean;
  bootstrapStatus: DeckListBootstrapStatus;
}

function deriveDeckListEmptyReason({
  rawCount,
  loadSample,
  bootstrapStatus,
}: DeriveDeckListEmptyReasonOptions): DeckListEmptyReason | undefined {
  if (rawCount > 0) return undefined;
  if (loadSample && (bootstrapStatus === "checking" || bootstrapStatus === "idle")) return "checking";
  if (loadSample && bootstrapStatus === "error") return "error";
  return "confirmed-empty";
}

function buildDeckListSections(
  {
    decks,
    cards,
    sessionsByDeckId,
    enabled,
    language,
  }: {
    decks: Deck[];
    cards: Card[];
    sessionsByDeckId: Partial<Record<DeckId, StudySession>>;
    enabled: boolean;
    language: string;
  },
  now: number
) {
  const cardsByDeck = new Map<DeckId, Card[]>();
  for (const card of cards) {
    const group = cardsByDeck.get(card.deckId) ?? [];
    group.push(card);
    cardsByDeck.set(card.deckId, group);
  }
  let nextDueAt: number | undefined;
  const totals = { due: 0, new: 0 };
  const buildItem = (deck: Deck) => {
    const deckCards = cardsByDeck.get(deck.id) ?? [];
    const review = enabled ? countReviewCards(deckCards, getStudyFilter(deck), now) : undefined;
    if (review) {
      totals.due += review.due;
      totals.new += review.new;
      if (review.nextDueAt !== undefined) nextDueAt = Math.min(nextDueAt ?? review.nextDueAt, review.nextDueAt);
    }
    return { deck, cardCount: deckCards.length, ...(review ? { review } : {}) };
  };
  const nameCollator = getNameCollator(language);
  const { active, inactive } = groupDecksByStudyStatus(decks, sessionsByDeckId);
  const studying = active
    .sort((left, right) => compareActiveDecks(left, right, nameCollator))
    .map(({ deck, session }) => ({ ...buildItem(deck), studySession: session }));
  const remaining = inactive.sort((left, right) => nameCollator.compare(left.name, right.name)).map(buildItem);
  const reviewNow = remaining.filter((item) => item.review && item.review.due + item.review.new > 0);
  reviewNow.sort(
    (a, b) =>
      (a.review?.earliestDueAt ?? Number.POSITIVE_INFINITY) - (b.review?.earliestDueAt ?? Number.POSITIVE_INFINITY) ||
      nameCollator.compare(a.deck.name, b.deck.name)
  );
  const other = remaining.filter((item) => !item.review || item.review.due + item.review.new === 0);
  return { studying, reviewNow, other, ...(enabled ? { totals } : {}), nextDueAt };
}

export const useDeckListState = () => {
  const cards = useCards();
  const decks = useDecks();
  const sessionsByDeckId = useStudySessions();
  const preferences = usePreferences();
  const { uid } = useAuth();
  const { i18n } = useTranslation();
  const { bootstrapStatus, pendingContinue } = useStore(deckListStore);

  const sections = useDeadlineQuery(buildDeckListSections, [
    { decks, cards, sessionsByDeckId, enabled: preferences.study.useCardInterval, language: i18n.language },
  ]);

  const emptyReason = deriveDeckListEmptyReason({
    rawCount: decks.length,
    loadSample: preferences.loadSample,
    bootstrapStatus,
  });

  return {
    ...sections,
    continuingDeckId: pendingContinue?.uid === uid ? pendingContinue.deckId : undefined,
    emptyReason,
  };
};
