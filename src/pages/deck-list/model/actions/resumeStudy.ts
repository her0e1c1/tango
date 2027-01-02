import { getAuthUid } from "@/entities/auth";
import { getStudySession, touchStudySession } from "@/entities/study-session";
import { getSaveFailureKey } from "@/shared/api";
import { showToast } from "@/shared/ui/toast";
import { deckListStore } from "../store";

export async function resumeStudy(deckId: string): Promise<boolean> {
  const uid = getAuthUid();
  const session = getStudySession(deckId);
  if (session?.remote.uid !== uid || deckListStore.getState().pendingContinue?.uid === uid) return false;

  // Claim acceptance before awaiting so rapid activation cannot start a second Continue.
  const pendingContinue = { uid, deckId };
  const isCurrent = () => getAuthUid() === uid && deckListStore.getState().pendingContinue === pendingContinue;
  deckListStore.setState({ pendingContinue });
  try {
    await touchStudySession(deckId);
  } catch (error) {
    // The saved time only orders the Deck list, so the session can still be studied without it.
    if (isCurrent()) showToast({ messageKey: getSaveFailureKey(error, "studySession.syncFailure"), tone: "error" });
  }
  // The session can end or be replaced during the wait, for example on another device.
  const resumable = isCurrent() && getStudySession(deckId)?.sessionId === session.sessionId;
  // An earlier account's result must not release a newer account's pending operation.
  if (deckListStore.getState().pendingContinue === pendingContinue)
    deckListStore.setState({ pendingContinue: undefined });
  return resumable;
}
