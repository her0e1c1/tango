import { createStore } from "zustand/vanilla";

interface StudySessionStartState {
  /** The start whose save is still awaited. It outlives the visit that began it. */
  pendingStart: { uid: string } | undefined;
}

export const studySessionStartStore = createStore<StudySessionStartState>()(() => ({
  pendingStart: undefined,
}));
