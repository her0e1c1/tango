import { useStore } from "zustand";
import { cancelCardDeletion } from "./actions/cancelCardDeletion";
import { confirmCardDeletion } from "./actions/confirmCardDeletion";
import { cardListStore } from "./store";

export function useCardDeletionModel() {
  const target = useStore(cardListStore, (state) => state.deletionTarget);
  const pending = useStore(cardListStore, (state) => state.mutationId !== undefined);

  return { target, pending, cancel: cancelCardDeletion, confirm: confirmCardDeletion };
}
