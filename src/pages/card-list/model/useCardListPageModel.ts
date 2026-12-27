import { useStore } from "zustand";
import { useResetStoreOnMount } from "@/shared/lib/useResetStoreOnMount";
import { useCardReturn } from "./actions/useCardReturn";
import { useCardListShortcuts } from "./actions/useCardListShortcuts";
import { cardListStore } from "./store";

export function useCardListPageModel() {
  useResetStoreOnMount(cardListStore);
  useCardReturn();
  const dialogOpen = useStore(cardListStore, (state) => state.deletionTarget != null);
  const answerOpen = useStore(cardListStore, (state) => state.shownCard != null);
  useCardListShortcuts(dialogOpen || answerOpen);

  return { dialogOpen, answerOpen };
}
