import { useStore } from "zustand";

import type { DeckId } from "@/entities/deck/@x/study-session";
import { getStudySession, studySessionStore } from "./store";
import type { StudySession, StudySessions } from "./types";

/** Keeps single-deck consumers isolated from updates to unrelated sessions. */
export const useStudySession = (deckId: DeckId): StudySession | undefined =>
  useStore(studySessionStore, () => getStudySession(deckId));

/** Exposes the full map to consumers that compare or order progress across decks. */
export const useStudySessions = (): StudySessions => useStore(studySessionStore, (state) => state.sessionsByDeckId);

export function useRemoteStudySessionsLoading(): boolean {
  return useStore(studySessionStore, (state) => state.remoteLoading);
}
