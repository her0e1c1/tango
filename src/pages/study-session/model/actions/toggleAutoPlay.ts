import { getStudySession } from "@/entities/study-session";
import { studySessionPageStore } from "../store";
import { isStudyOperationPending } from "../queries/isStudyOperationPending";

export function toggleAutoPlay(): void {
  const { owner, operationSessionId, pendingOperations } = studySessionPageStore.getState();
  if (
    owner !== undefined &&
    isStudyOperationPending(
      pendingOperations,
      owner.uid,
      getStudySession(owner.deckId)?.sessionId ?? operationSessionId
    )
  )
    return;
  studySessionPageStore.setState((state) => ({
    pageState: { ...state.pageState, autoPlay: !state.pageState.autoPlay },
  }));
}
