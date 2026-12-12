import { getStudySession } from "@/entities/study-session";
import { studySessionPageStore } from "../store";
import { isStudyOperationPending } from "../studyOperations";

export function toggleAutoPlay(): void {
  const { owner } = studySessionPageStore.getState();
  if (owner !== undefined && isStudyOperationPending(owner.uid, getStudySession(owner.deckId)?.sessionId)) return;
  studySessionPageStore.setState((state) => ({
    pageState: { ...state.pageState, autoPlay: !state.pageState.autoPlay },
  }));
}
