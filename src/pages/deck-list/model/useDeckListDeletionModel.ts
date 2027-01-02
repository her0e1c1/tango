import { useState } from "react";

import { getCards } from "@/entities/card";
import { type DeckId, getDecks } from "@/entities/deck";
import {
  cancelDeckDeletion,
  confirmDeckDeletion,
  getDeckDeletionTarget,
  requestDeckDeletion,
  useDeckDeletionState,
} from "@/features/deck-deletion";
import { useMountedGuard } from "@/shared/lib/useMountedGuard";

export function useDeckListDeletionModel() {
  const { target, setTarget, pending, setPending } = useDeckDeletionState();
  const [deletedDeckId, setDeletedDeckId] = useState<DeckId>();
  const isMounted = useMountedGuard();
  const shown = getDeckDeletionTarget(target);

  return {
    target: shown,
    pending,
    isDeleting: (id: string) => pending && shown?.deckId === id,
    request: (id: string) => requestDeckDeletion(id, { pending, decks: getDecks(), cards: getCards(), setTarget }),
    cancel: () => cancelDeckDeletion({ pending, setTarget }),
    deletedDeckId,
    confirm: () =>
      confirmDeckDeletion({
        target,
        pending,
        setTarget,
        setPending,
        isMounted,
        onDeleted: () => setDeletedDeckId(target?.deck.id),
      }),
  };
}
