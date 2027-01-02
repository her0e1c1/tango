import { classifyFsrsState, type FsrsState } from "@/entities/card/@x/study-session";
import { isDeckTagSelectionMatching } from "@/entities/deck/@x/study-session";

import type { StudySession, StudyHistoryPeriod, StudyHistoryRecord, StudySessionSnapshot } from "./types";

type ResolvedStudySession<Card> =
  { status: "preparing" | "invalid" } | { status: "studying"; session: StudySession; card: Card };

/** Card fields needed to decide whether the Card belongs in a study session. */
interface StudyCardSelectionCard {
  fsrs: FsrsState | null;
  tags: readonly string[];
}

/** Deck-owned filters that define the study-session candidate set. */
interface StudyCardSelectionDeck {
  selectedTags: readonly string[];
  tagAndFilter: boolean;
}

// Eligibility stays in input order; only session creation applies order, shuffle and limits.
export function selectStudyCardsWithDeadline<TCard extends StudyCardSelectionCard>(
  cards: readonly TCard[],
  deck: StudyCardSelectionDeck,
  useCardInterval: boolean,
  now: number
): { cards: TCard[]; waitingCardCount: number; nextDueAt: number | undefined } {
  const selected: TCard[] = [];
  let waitingCardCount = 0;
  let nextDueAt: number | undefined;
  for (const card of cards) {
    if (!isDeckTagSelectionMatching(card.tags, deck.selectedTags, deck.tagAndFilter)) continue;
    const timing = classifyFsrsState(card.fsrs, now);
    if (useCardInterval && timing.status === "future") {
      nextDueAt = nextDueAt === undefined ? timing.dueAt : Math.min(nextDueAt, timing.dueAt);
      waitingCardCount += 1;
    } else selected.push(card);
  }
  return { cards: selected, waitingCardCount, nextDueAt };
}

// Counts what a review-schedule session would select now; nextDueAt is when the counts next change.
export function countReviewCards(
  cards: readonly StudyCardSelectionCard[],
  deck: StudyCardSelectionDeck,
  now: number
): { due: number; new: number; earliestDueAt: number | undefined; nextDueAt: number | undefined } {
  const selected = selectStudyCardsWithDeadline(cards, deck, true, now);
  let due = 0;
  let newCount = 0;
  let earliestDueAt: number | undefined;
  for (const card of selected.cards) {
    const timing = classifyFsrsState(card.fsrs, now);
    if (timing.status === "new") newCount += 1;
    else if (timing.status === "due") {
      due += 1;
      earliestDueAt = Math.min(earliestDueAt ?? timing.dueAt, timing.dueAt);
    }
  }
  return { due, new: newCount, earliestDueAt, nextDueAt: selected.nextDueAt };
}

export function selectStudyCards<TCard extends StudyCardSelectionCard>(
  cards: readonly TCard[],
  deck: StudyCardSelectionDeck
): TCard[] {
  return cards.filter((card) => isDeckTagSelectionMatching(card.tags, deck.selectedTags, deck.tagAndFilter));
}

// One document holds the whole card order. Firestore rejects a document over 1 MiB or with more than 40,000 index
// entries, and every Card ID is one entry, so this stays clear of both limits.
export const maxStudySessionCards = 25_000;

// Resolves whether an active session can study now, is waiting for Cards, or is invalid.
export const resolveStudySession = <Card extends { id: string }>(
  session: StudySession | undefined,
  cards: readonly Card[],
  hasCards = cards.length > 0
): ResolvedStudySession<Card> => {
  if (session == null) return { status: "invalid" };

  const cardId = session.cardOrderIds[session.currentIndex];
  if (cardId == null) return { status: "invalid" };

  const card = cards.find(({ id }) => id === cardId);
  if (card != null) return { status: "studying", session, card };

  // Scoped callers retain the existing global cache-emptiness heuristic; read-state redesign belongs to #947.
  return { status: hasCards ? "invalid" : "preparing" };
};

export const canMoveStudySession = (session: StudySession): boolean =>
  session.currentIndex + 1 >= 0 && session.currentIndex + 1 < session.cardOrderIds.length;

// Creation time orders runs across devices without confusing it with domain or recent-study time.
export function compareStudySessionCreation(left: StudySession, right: StudySession): number {
  return (left.remote.createdAt ?? 0) - (right.remote.createdAt ?? 0) || left.sessionId.localeCompare(right.sessionId);
}

// A new run must be the latest of its Deck even when this device's clock is behind the one that created an earlier
// run, so it is created after every run of the Deck that this device has received.
export function nextStudySessionCreation(
  history: readonly StudySessionSnapshot[],
  deckId: string,
  now: number
): number {
  return history.reduce(
    (latest, { session }) =>
      session.deckId === deckId ? Math.max(latest, (session.remote.createdAt ?? 0) + 1) : latest,
    now
  );
}

export function getStudyHistory(
  history: StudySessionSnapshot[],
  period: StudyHistoryPeriod,
  deckId: string | null,
  metric: "started" | "completed"
): StudyHistoryRecord[] {
  return history.flatMap(({ session, endReason, endedAt }) => {
    if (deckId !== null && session.deckId !== deckId) return [];
    if (metric === "completed" && endReason !== "completed") return [];
    const occurredAt = metric === "started" ? session.remote.startedAt : endedAt;
    if (occurredAt === null || occurredAt < period.start || occurredAt >= period.end) return [];
    return [
      {
        sessionId: session.sessionId,
        deckId: session.deckId,
        startedAt: session.remote.startedAt,
        endedAt,
        endReason,
        cardCount: session.cardOrderIds.length,
        occurredAt,
      },
    ];
  });
}
