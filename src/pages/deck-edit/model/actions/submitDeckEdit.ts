import { getAuthUid } from "@/entities/auth";
import { type DeckId, editDeck, getDecks, mustFindDeckById } from "@/entities/deck";
import type { DeckFormFields } from "@/features/deck-form";
import { showToast } from "@/shared/ui/toast";

import { deckEditPageStore as store } from "../store";

export async function submitDeckEdit(
  deckId: DeckId,
  values: DeckFormFields,
  dirtyFields: Partial<Record<keyof DeckFormFields, boolean>>
): Promise<boolean> {
  const { deletionTarget, deletionId, submission: pending } = store.getState();
  if (deletionTarget !== undefined || deletionId !== undefined) return false;
  if (pending !== undefined) {
    // Keep concurrent submissions pending, but let only the original caller navigate.
    await pending;
    return false;
  }

  const uid = getAuthUid();
  // Write only the fields this editor changed so the save keeps newer values from another client.
  const changes = {
    name: dirtyFields.name ? values.name : undefined,
    category: dirtyFields.category ? values.category : undefined,
  };
  const save = async (): Promise<void> => {
    const deck = mustFindDeckById(getDecks(), deckId);
    if (deck.uid !== uid) throw new Error("Deck owner does not match the authenticated user");
    await editDeck(uid, { ...changes, id: deckId });
  };
  const submission = save()
    .then(() => {
      if (getAuthUid() !== uid) return false;
      // Shared Toast lifetime covers persistence that finishes after the editor unmounts.
      showToast({ messageKey: "deckForm.toast.updated", messageParams: { name: values.name }, tone: "success" });
      return true;
    })
    .catch(() => {
      if (getAuthUid() === uid) showToast({ messageKey: "toast.saveFailure", tone: "error" });
      return false;
    });
  store.setState({ submission });

  try {
    const saved = await submission;
    return saved && store.getState().submission === submission;
  } finally {
    // An earlier visit must never release the current editor's save.
    if (store.getState().submission === submission) store.setState({ submission: undefined });
  }
}
