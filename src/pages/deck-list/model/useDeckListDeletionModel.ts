import { useCards } from "@/entities/card";
import { useDecks } from "@/entities/deck";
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
  const cards = useCards();
  const decks = useDecks();
  const isMounted = useMountedGuard();
  const shown = getDeckDeletionTarget(target);

  return {
    target: shown,
    pending,
    isDeleting: (id: string) => pending && shown?.deckId === id,
    request: (id: string) => requestDeckDeletion(id, { pending, decks, cards, setTarget }),
    cancel: () => cancelDeckDeletion({ pending, setTarget }),
    confirm: () => confirmDeckDeletion({ target, pending, setTarget, setPending, isMounted }),
  };
}
