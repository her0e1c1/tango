import { getAuthUid } from "@/entities/auth";
import { getStudySession, setStudySessionIndex } from "@/entities/study-session";
import { showToast } from "@/shared/ui/toast";
import { studySessionPageStore as store } from "../store";
import { runStudyOperation } from "./runStudyOperation";
import { isCurrentStudyOperation } from "../queries/isCurrentStudyOperation";
import { hideBackText } from "./hideBackText";

export async function updateStudyIndex(deckId: string, targetIndex: number): Promise<void> {
  const { owner } = store.getState();
  if (owner?.deckId !== deckId || owner.uid !== getAuthUid()) return;
  const session = getStudySession(deckId);
  if (session === undefined) return;
  try {
    const moved = await runStudyOperation(owner.uid, session, { type: "MOVE", index: targetIndex }, () =>
      setStudySessionIndex(deckId, targetIndex)
    );
    if (moved?.value && isCurrentStudyOperation(owner, session.sessionId)) hideBackText();
  } catch {
    if (isCurrentStudyOperation(owner, session.sessionId))
      showToast({ messageKey: "toast.saveFailure", tone: "error" });
  }
}
