import { useState } from "react";
import { useStore } from "zustand";
import type { DeckId } from "@/entities/deck";
import { useStudySession } from "@/entities/study-session";
import { usePreferences } from "@/entities/preference";
import { studySessionPageStore } from "../store";
import { isStudyOperationPending } from "./isStudyOperationPending";

export function useStudySessionPageState(uid: string, deckId: DeckId) {
  // A new mount can render before the old visit's cleanup. Never expose that visit's completion,
  // even when its UID and Deck match; entering the Page will install a fresh owner identity.
  const [previousOwner] = useState(() => studySessionPageStore.getState().owner);
  const session = useStudySession(deckId);
  const state = useStore(studySessionPageStore);
  const preferences = usePreferences();
  const entered = state.owner !== previousOwner && state.owner?.uid === uid && state.owner.deckId === deckId;
  // Pending work belongs to the session, so a returning visit still sees it. Only the visit that started it
  // keeps tracking it after the session disappears locally.
  const swipePending = isStudyOperationPending(
    state.pendingOperations,
    uid,
    session?.sessionId ?? (entered ? state.operationSessionId : undefined)
  );
  if (entered) {
    return {
      ...state.pageState,
      completion: session ? undefined : state.pageState.completion,
      swipePending,
    };
  }
  return {
    ...studySessionPageStore.getInitialState().pageState,
    autoPlay: preferences.study.defaultAutoPlay,
    swipePending,
  };
}
