import { createStore } from "zustand/vanilla";
import type { Actor } from "xstate";
import type { DeckId } from "@/entities/deck";
import type { studyOperationMachine } from "@/entities/study-session";

interface StudyCompletion {
  cardCount: number;
}

interface StudySessionPageState {
  completion: StudyCompletion | undefined;
  showBackText: boolean;
  helpOpen: boolean;
  autoPlay: boolean;
}

interface StudySessionPageStore {
  owner: { uid: string; deckId: DeckId } | undefined;
  // The session of the visit's latest accepted operation keeps that operation visible after a snapshot
  // removes the session locally, such as a final answer that is still awaiting acknowledgement.
  operationSessionId: string | undefined;
  // Pending operations by UID and session. Entering the Page leaves them in place, so an accepted save
  // keeps blocking its session after the visit that started it ends.
  operations: Record<string, Actor<typeof studyOperationMachine>>;
  pageState: StudySessionPageState;
}

export const studySessionPageStore = createStore<StudySessionPageStore>()(() => ({
  owner: undefined,
  operationSessionId: undefined,
  operations: {},
  pageState: {
    completion: undefined,
    showBackText: false,
    helpOpen: false,
    autoPlay: false,
  },
}));
