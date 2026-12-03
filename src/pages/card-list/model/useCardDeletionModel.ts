import { useStore } from "zustand";
import { cancelCardDeletion } from "./actions/cancelCardDeletion";
import { confirmCardDeletion } from "./actions/confirmCardDeletion";
import { isCardMutationPending } from "./queries/isCardMutationPending";
import { cardListStore } from "./store";

export function useCardDeletionModel() {
  const target = useStore(cardListStore, (state) => state.deletionTarget);
  const pending = useStore(cardListStore, isCardMutationPending);

  return { target, pending, cancel: cancelCardDeletion, confirm: confirmCardDeletion };
}
