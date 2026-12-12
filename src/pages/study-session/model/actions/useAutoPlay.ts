import { useEffect } from "react";
import { useStore } from "zustand";
import { usePreferences } from "@/entities/preference";
import { canChangeStudySession, getStudySession } from "@/entities/study-session";
import { studySessionPageStore } from "../store";
import type { StudySessionState } from "../queries/useStudyQuery";
import { getStudyRun } from "../queries/isStudyOperationPending";
import { updateStudyIndex } from "./updateStudyIndex";

export function useAutoPlay(sessionState: StudySessionState): void {
  const {
    owner,
    studyRuns,
    pageState: { autoPlay, helpOpen },
  } = useStore(studySessionPageStore);
  const {
    study: { cardInterval },
  } = usePreferences();
  // Help pauses only the timer, preserving the user's explicit playback choice.
  const session =
    sessionState.status === "studying" &&
    autoPlay &&
    !helpOpen &&
    cardInterval > 0 &&
    owner?.deckId === sessionState.session.deckId &&
    // One check covers both a pending save for this run and a move past the last Card.
    canChangeStudySession(getStudyRun(studyRuns, owner.uid, sessionState.session.sessionId), sessionState.session, {
      type: "MOVE",
      index: sessionState.session.currentIndex + 1,
    })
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
