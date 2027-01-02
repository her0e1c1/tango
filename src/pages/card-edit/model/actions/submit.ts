import { authSessionStore, getAuthSession, getAuthUid } from "@/entities/auth";
import {
  editCard,
  findCardById,
  getCardContentChanges,
  waitForCardContent,
  type CardContentInput,
  type CardId,
} from "@/entities/card";
import { deckStore } from "@/entities/deck";
import { getSaveFailureKey } from "@/shared/api";
import { showToast } from "@/shared/ui/toast";

const pendingEdits = new Map<CardId, AbortController>();

interface SubmitCardEditInput {
  cardId: CardId;
  /** Content the editor opened with. */
  opening: CardContentInput;
  values: CardContentInput;
}

export async function submit({ cardId, opening, values }: SubmitCardEditInput): Promise<boolean> {
  // Write only the fields this editor changed, so newer values saved by another client survive.
  // The copy also keeps later draft changes out of the pending save.
  const changes = getCardContentChanges(opening, values);
  // An unchanged Card needs neither a write nor an "updated" notification; the editor just closes.
  if (Object.keys(changes).length === 0) return true;

  const uid = getAuthUid();
  // Re-entering this Card starts a newer operation; its predecessor must never announce a stale result.
  pendingEdits.get(cardId)?.abort();
  const completion = new AbortController();
  pendingEdits.set(cardId, completion);
  const { signal } = completion;
  // Initializing may roll back to the same user when sign-out is refused.
  const stopAuth = authSessionStore.subscribe((session) => {
    if (session.status !== "initializing" && (session.status !== "authenticated" || session.uid !== uid))
      completion.abort();
  });
  // Deck removal must end this operation even if no later Card snapshot arrives.
  const stopDeck = deckStore.subscribe(() => {
    if (findCardById(cardId)?.uid !== uid) completion.abort();
  });
  const cancelled = Promise.withResolvers<boolean>();
  const cancel = () => cancelled.resolve(false);
  signal.addEventListener("abort", cancel, { once: true });

  async function save(): Promise<boolean> {
    try {
      await editCard(uid, { ...changes, id: cardId });
    } catch (error) {
      await notifyCardResult(uid, cardId, completion, {
        messageKey: getSaveFailureKey(error, "toast.saveFailure"),
        tone: "error",
      });
      return false;
    }

    const confirmed = await waitForCardContent(uid, cardId, changes, signal);
    if (confirmed === undefined) return false;
    // Name the Card by its confirmed front, which another client may have changed.
    return notifyCardResult(uid, cardId, completion, {
      messageKey: "cardForm.toast.updated",
      messageParams: { name: confirmed.frontText },
      tone: "success",
    });
  }

  try {
    return await Promise.race([save(), cancelled.promise]);
  } finally {
    stopAuth();
    stopDeck();
    signal.removeEventListener("abort", cancel);
    if (pendingEdits.get(cardId) === completion) pendingEdits.delete(cardId);
  }
}

async function notifyCardResult(
  uid: string,
  cardId: CardId,
  completion: AbortController,
  toast: Parameters<typeof showToast>[0]
): Promise<boolean> {
  const { signal } = completion;
  // A second auth check may start before the previous decision's continuation resumes.
  while (getAuthUid() !== uid) {
    if (!(await waitForOwner(uid, signal))) return false;
  }
  if (signal.aborted || pendingEdits.get(cardId) !== completion) return false;
  showToast(toast);
  return true;
}

function waitForOwner(uid: string, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    function check() {
      const session = getAuthSession();
      if (!signal.aborted && session.status === "initializing") return;
      stop();
      signal.removeEventListener("abort", check);
      resolve(!signal.aborted && session.status === "authenticated" && session.uid === uid);
    }
    const stop = authSessionStore.subscribe(check);
    signal.addEventListener("abort", check, { once: true });
    check();
  });
}
