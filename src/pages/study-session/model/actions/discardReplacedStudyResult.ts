import { studySessionPageStore } from "../store";

export function discardReplacedStudyResult(sessionId: string | undefined): void {
  const { operationSessionId, pageState } = studySessionPageStore.getState();
  // An absent run may be a local final answer. A different run supersedes the old result even if it later ends.
  if (!sessionId || !operationSessionId || sessionId === operationSessionId) return;
  studySessionPageStore.setState({
    operationSessionId: undefined,
    pageState: { ...pageState, completion: undefined },
  });
}
