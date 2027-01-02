import { authSessionStore, getAuthSession, getAuthUid } from "@/entities/auth";
import { type Deck, editDeck, getDecks } from "@/entities/deck";
import type { DeckFormFields } from "@/features/deck-form";
import { showToast } from "@/shared/ui/toast";

import { deckEditPageStore as store } from "../store";

// Signing out hides the account while it checks for unsaved changes, and restores it when it is refused.
async function isAccountKept(uid: string): Promise<boolean> {
  if (getAuthUid() !== uid && getAuthSession().status === "initializing") {
    const { promise, resolve } = Promise.withResolvers<void>();
    const stop = authSessionStore.subscribe(() => {
      if (getAuthSession().status !== "initializing") resolve();
    });
    await promise;
    stop();
  }
  return getAuthUid() === uid;
}

export async function submitDeckEdit(opening: Deck, values: DeckFormFields): Promise<boolean> {
  const { deletionTarget, deletionId, submission: pending } = store.getState();
  if (deletionTarget !== undefined || deletionId !== undefined) return false;
  if (pending !== undefined) {
    // Keep concurrent submissions pending, but let only the original caller navigate.
    await pending;
    return false;
  }

  const uid = getAuthUid();
  // Write only the fields this editor changed, so newer values saved by another client survive.
  const changes = {
    name: values.name === opening.name ? undefined : values.name,
    category: values.category === opening.category ? undefined : values.category,
  };
  // An unchanged Deck needs neither a write nor an "updated" notification; the editor just closes.
  if (changes.name === undefined && changes.category === undefined) return true;

  const deck = getDecks().find((candidate) => candidate.id === opening.id);
  if (deck === undefined) {
    // An open editor outlives its Deck in the loaded data, for example after a deletion on another device.
    showToast({ messageKey: "deckForm.toast.unavailable", tone: "error" });
    return false;
  }

  const save = async (): Promise<string> => {
    if (deck.uid !== uid) throw new Error("Deck owner does not match the authenticated user");
    await editDeck(uid, { ...changes, id: opening.id });
    return changes.name ?? deck.name;
  };
  const submission = save()
    .then(async (name) => {
      if (!(await isAccountKept(uid))) return false;
      // Shared Toast lifetime covers persistence that finishes after the editor unmounts.
      showToast({ messageKey: "deckForm.toast.updated", messageParams: { name }, tone: "success" });
      return true;
    })
    .catch(async () => {
      if (await isAccountKept(uid)) showToast({ messageKey: "toast.saveFailure", tone: "error" });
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
