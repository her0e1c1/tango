import { useEffect } from "react";
import { useStore } from "zustand";
import { usePreferences } from "@/entities/preference";
import { canMoveStudySession, getStudySession } from "@/entities/study-session";
import { studySessionPageStore } from "../store";
import type { StudySessionState } from "../queries/useStudyQuery";
import { useStudyOperationPending } from "../queries/useStudyOperationPending";
import { updateStudyIndex } from "./updateStudyIndex";

export function useAutoPlay(sessionState: StudySessionState): void {
  const {
    owner,
    pageState: { autoPlay, helpOpen },
  } = useStore(studySessionPageStore);
  const pending = useStudyOperationPending(
    owner?.uid,
    sessionState.status === "studying" ? sessionState.session.sessionId : undefined
  );
  const {
    study: { cardInterval },
  } = usePreferences();
  // Help pauses only the timer, preserving the user's explicit playback choice.
  const session =
    sessionState.status === "studying" &&
    autoPlay &&
    !helpOpen &&
    !pending &&
    cardInterval > 0 &&
    owner?.deckId === sessionState.session.deckId &&
    canMoveStudySession(sessionState.session)
      ? sessionState.session
      : undefined;

  useEffect(() => {
    if (session === undefined) return;
    const timeout = window.setTimeout(() => {
      // A departed visit must not advance a matching session in a later visit.
      const current = studySessionPageStore.getState();
      if (current.owner !== owner || !current.pageState.autoPlay || current.pageState.helpOpen) return;
      // Nor may it advance a session that has been restarted or moved since scheduling.
      const latest = getStudySession(session.deckId);
      if (latest?.sessionId !== session.sessionId || latest.currentIndex !== session.currentIndex) return;
      void updateStudyIndex(session.deckId, session.currentIndex + 1);
    }, cardInterval * 1000);
    return () => window.clearTimeout(timeout);
  }, [session, owner, cardInterval]);
}
