import { useStore } from "zustand";
import { useDeck } from "@/entities/deck";
import { useResetStoreOnMount } from "@/shared/lib/useResetStoreOnMount";
import { useCardListShortcuts } from "./actions/useCardListShortcuts";
import { isCardDeletionDialogOpen } from "./queries/isCardDeletionDialogOpen";
import { cardListStore } from "./store";

export function useCardListRouteModel(deckId: string | undefined) {
  if (deckId == null) throw new Error("invalid deck id");
  const deck = useDeck(deckId);
  return { deckId, deck };
}

export function useCardListPageModel() {
  useResetStoreOnMount(cardListStore);
  const dialogOpen = useStore(cardListStore, isCardDeletionDialogOpen);
  const answerOpen = useStore(cardListStore, (state) => state.shownCard != null);
  useCardListShortcuts(dialogOpen || answerOpen);

  return { dialogOpen, answerOpen };
}
