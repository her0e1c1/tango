import { useEffect, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import { usePreferences } from "@/entities/preference";
import { canMoveStudySession, getStudySession } from "@/entities/study-session";
import { studySessionPageStore } from "../store";
import type { StudySessionState } from "../queries/useStudyQuery";
import { updateStudyIndex } from "./updateStudyIndex";

const subscribeToVisibility = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};
const isDocumentVisible = () => document.visibilityState === "visible";

export function useAutoPlay(sessionState: StudySessionState): void {
  const {
    owner,
    isSaving,
    pageState: { autoPlay, helpOpen },
  } = useStore(studySessionPageStore);
  const {
    study: { cardInterval },
  } = usePreferences();
  const visible = useSyncExternalStore(subscribeToVisibility, isDocumentVisible);
  // Help and a hidden document pause only the timer, preserving the user's explicit playback choice.
  const session =
    sessionState.status === "studying" &&
    autoPlay &&
    !helpOpen &&
    visible &&
    !isSaving &&
    cardInterval > 0 &&
    owner?.deckId === sessionState.session.deckId &&
    canMoveStudySession(sessionState.session)
      ? sessionState.session
      : undefined;

  useEffect(() => {
    if (session === undefined) return;
    const timeout = window.setTimeout(() => {
      // The timer can fire before React handles the event that hides the document.
      if (!isDocumentVisible()) return;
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
