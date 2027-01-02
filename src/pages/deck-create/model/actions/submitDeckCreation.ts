import { generateId } from "@/shared/lib/generateId";
import { getAuthUid } from "@/entities/auth";
import { createDeck, type DeckId } from "@/entities/deck";
import type { DeckFormFields } from "@/features/deck-form";
import { getSaveFailureKey } from "@/shared/api";
import { showToast } from "@/shared/ui/toast";

import { deckCreatePageStore as store } from "../store";

export interface SubmittedDeck {
  deckId: DeckId;
  name: string;
  mutationId: symbol;
}

export async function submitDeckCreation(values: DeckFormFields): Promise<SubmittedDeck | undefined> {
  if (store.getState().mutationId !== undefined) return;
  // Lock synchronously so submissions cannot outrun the form's next render.
  const mutationId = Symbol();
  store.setState({ mutationId });
  const uid = getAuthUid();
  try {
    const deckId = generateId();
    await createDeck(uid, {
      id: deckId,
      name: values.name,
      category: values.category,
    });
    // Writes survive navigation, but resetting the store detaches their results.
    if (store.getState().mutationId !== mutationId) return;
    if (getAuthUid() !== uid) {
      store.setState({ mutationId: undefined });
      return;
    }
    return { deckId, name: values.name, mutationId };
  } catch (error) {
    if (store.getState().mutationId === mutationId) {
      store.setState({ mutationId: undefined });
      if (getAuthUid() === uid)
        showToast({ messageKey: getSaveFailureKey(error, "deckForm.toast.createFailure"), tone: "error" });
    }
    return;
  }
}
