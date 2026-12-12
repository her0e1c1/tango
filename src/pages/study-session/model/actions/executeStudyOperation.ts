import { getAuthUid } from "@/entities/auth";
import { getStudySession } from "@/entities/study-session";
import { showToast } from "@/shared/ui/toast";
import { saveStudyOperation } from "./saveStudyOperation";
import { showStudyResult } from "./showStudyResult";
import { studySessionPageStore } from "../store";
import { runStudyOperation } from "./runStudyOperation";
import { isCurrentStudyOperation } from "../queries/isCurrentStudyOperation";
import type { StudyOperation } from "../studyOperation";

export async function executeStudyOperation(operation: StudyOperation): Promise<void> {
  const { owner } = studySessionPageStore.getState();
  if (owner?.uid !== operation.uid || owner.deckId !== operation.deckId || getAuthUid() !== operation.uid) return;
  const session = getStudySession(operation.deckId);
  if (session?.sessionId !== operation.sessionId) return;
  try {
    const saved = await runStudyOperation(
      operation.uid,
      { ...session, lastStudiedAt: operation.answeredAt },
      { type: "ADVANCE" },
      () => saveStudyOperation(operation, session)
    );
    if (!saved || !isCurrentStudyOperation(owner, operation.sessionId)) return;
    showStudyResult(saved.value.endReason === "completed", operation.cardCount, operation.direction);
  } catch {
    if (isCurrentStudyOperation(owner, operation.sessionId))
      showToast({ messageKey: "studySession.answerSaveFailure", tone: "error" });
  }
}
