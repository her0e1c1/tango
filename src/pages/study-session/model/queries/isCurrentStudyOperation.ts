import { getAuthUid } from "@/entities/auth";
import { getStudySession } from "@/entities/study-session";
import { studySessionPageStore } from "../store";

export function isCurrentStudyOperation(owner: { uid: string; deckId: string }, sessionId: string): boolean {
  const state = studySessionPageStore.getState();
  if (state.owner !== owner || getAuthUid() !== owner.uid || state.operationSessionId !== sessionId) return false;
  const current = getStudySession(owner.deckId);
  return current === undefined || current.sessionId === sessionId;
}
