import { showToast } from "@/shared/ui/toast";

import { deckCreatePageStore as store } from "../store";
import type { SubmittedDeck } from "./submitDeckCreation";

export function completeDeckCreation({ name, mutationId }: SubmittedDeck): boolean {
  // Only the submission that still holds the lock may finish, so a rerun or a stale result stays silent.
  if (store.getState().mutationId !== mutationId) return false;
  store.setState({ mutationId: undefined });
  showToast({ messageKey: "deckForm.toast.created", messageParams: { name }, tone: "success" });
  return true;
}
