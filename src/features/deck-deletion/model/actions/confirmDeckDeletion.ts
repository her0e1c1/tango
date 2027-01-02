import { getAuthUid } from "@/entities/auth";
import { deleteDeck, getDecks } from "@/entities/deck";
import { abandonStudySession } from "@/entities/study-session";
import { showToast } from "@/shared/ui/toast";
import type { DeckDeletionTarget } from "../types";

export async function confirmDeckDeletion({
  target,
  pending,
  setTarget,
  setPending,
  isMounted,
  onDeleted,
}: {
  target: DeckDeletionTarget | undefined;
  pending: boolean;
  setTarget: (target: undefined) => void;
  setPending: (pending: boolean) => void;
  isMounted: () => boolean;
  onDeleted?: () => void;
}): Promise<void> {
  if (target == null || pending) return;
  const { deck } = target;
  const currentDeck = getDecks().find((candidate) => candidate.id === deck.id);
  if (currentDeck === undefined) {
    // The Deck can leave the loaded data while its confirmation is open.
    setTarget(undefined);
    showToast({ messageKey: "deckDeletion.toast.unavailable", tone: "error" });
    return;
  }

  const uid = getAuthUid();
  setPending(true);
  try {
    if (currentDeck.uid !== uid) throw new Error("Deck owner does not match the authenticated user");
    await deleteDeck(uid, deck.id);
    if (getAuthUid() !== uid) return;
    const onCleanupError = () => {
      if (isMounted() && getAuthUid() === uid)
        showToast({ messageKey: "deckDeletion.toast.cleanupFailure", tone: "error" });
    };
    // Session cleanup cannot change the outcome of the already accepted Deck deletion.
    void abandonStudySession(deck.id).catch(onCleanupError);
    if (!isMounted()) return;
    setTarget(undefined);
    showToast({ messageKey: "deckDeletion.toast.deleted", messageParams: { name: deck.name }, tone: "success" });
    onDeleted?.();
  } catch {
    if (isMounted() && getAuthUid() === uid) {
      // A failed attempt ends with the dialog closed; retry starts from a newly selected Deck.
      setTarget(undefined);
      showToast({
        messageKey: "deckDeletion.toast.failure",
        tone: "error",
      });
    }
  } finally {
    if (isMounted()) setPending(false);
  }
}
