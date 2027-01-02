import { getDecks } from "@/entities/deck/@x/card";
import { createStore } from "zustand/vanilla";

import { compareCardIds, listVisibleCards } from "./rules";
import { cardIdSchema } from "./schema";
import type { Card, CardId, RemoteCard } from "./types";

interface CardState {
  cardsById: Record<CardId, RemoteCard>;
  cardIdsByDeckId: ReadonlyMap<string, readonly CardId[]>;
  invalidCards: ReadonlyMap<CardId, Pick<RemoteCard, "deckId" | "uid"> | undefined>;
}

export const cardStore = createStore<CardState>(() => ({
  cardsById: {},
  cardIdsByDeckId: new Map(),
  invalidCards: new Map(),
}));

export function getCards(): Card[] {
  return listVisibleCards(cardStore.getState().cardsById, getDecks());
}

// Selects the Cards that the Deck's owner holds in it, in CardId order, without scanning other Decks' Cards.
export const selectCardsByDeckId = (state: CardState, deckId: string, uid: string | undefined): Card[] =>
  (state.cardIdsByDeckId.get(deckId) ?? [])
    .map((id) => state.cardsById[id])
    .filter((card): card is RemoteCard => card !== undefined && card.uid === uid);

export function getCardsByDeckId(deckId: string): Card[] {
  const uid = getDecks().find((deck) => deck.id === deckId)?.uid;
  return selectCardsByDeckId(cardStore.getState(), deckId, uid);
}

export const findCardById = (id: CardId): Card | undefined => {
  const cardId = cardIdSchema.parse(id);
  const card = Object.hasOwn(cardStore.getState().cardsById, cardId)
    ? cardStore.getState().cardsById[cardId]
    : undefined;
  return card && getDecks().some((deck) => deck.id === card.deckId && deck.uid === card.uid) ? card : undefined;
};

export const clearRemoteCards = (): void => {
  cardStore.setState({ cardsById: {}, cardIdsByDeckId: new Map(), invalidCards: new Map() });
};

function updateDeckIndex(
  cardsById: CardState["cardsById"],
  next: CardState["cardsById"],
  cardIdsByDeckId: CardState["cardIdsByDeckId"],
  changedIds: ReadonlySet<CardId>
): CardState["cardIdsByDeckId"] {
  const changedDecks = new Map<string, Set<CardId>>();
  function idsForDeck(deckId: string): Set<CardId> {
    const ids = changedDecks.get(deckId) ?? new Set(cardIdsByDeckId.get(deckId));
    changedDecks.set(deckId, ids);
    return ids;
  }
  for (const id of changedIds) {
    const previous = Object.hasOwn(cardsById, id) ? cardsById[id] : undefined;
    const current = Object.hasOwn(next, id) ? next[id] : undefined;
    // Content and FSRS edits preserve membership; only additions, removals and moves change the index.
    if (previous?.deckId === current?.deckId) continue;
    if (previous) idsForDeck(previous.deckId).delete(id);
    if (current) idsForDeck(current.deckId).add(id);
  }
  if (changedDecks.size === 0) return cardIdsByDeckId;
  const index = new Map(cardIdsByDeckId);
  for (const [deckId, ids] of changedDecks) {
    index.set(deckId, [...ids].sort(compareCardIds));
  }
  return index;
}

export function applyCardChanges(
  cards: readonly RemoteCard[],
  {
    removedCardIds = [],
    invalidCards = new Map(),
  }: {
    removedCardIds?: readonly CardId[];
    invalidCards?: CardState["invalidCards"];
  } = {}
): void {
  if (cards.length + removedCardIds.length + invalidCards.size === 0) return;
  const changedIds = new Set([...cards.map((card) => card.id), ...removedCardIds, ...invalidCards.keys()]);
  cardStore.setState(({ cardsById, cardIdsByDeckId, invalidCards: previousInvalidCards }) => {
    const next = { ...cardsById };
    const nextInvalidCards = new Map(previousInvalidCards);
    for (const id of changedIds) nextInvalidCards.delete(id);
    for (const [id, scope] of invalidCards) nextInvalidCards.set(id, scope);
    // Invalid changes hide the previous valid value without rewriting the saved document.
    for (const id of [...removedCardIds, ...invalidCards.keys()]) delete next[id];
    for (const card of cards) {
      if (card.deletedAt === null) next[card.id] = card;
      else delete next[card.id];
    }
    return {
      cardsById: next,
      cardIdsByDeckId: updateDeckIndex(cardsById, next, cardIdsByDeckId, changedIds),
      invalidCards: nextInvalidCards,
    };
  });
}
