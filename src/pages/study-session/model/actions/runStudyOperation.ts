import { studySessionPageStore as store } from "../store";
import { isStudyOperationPending } from "../queries/isStudyOperationPending";

/** Runs work as the session's only pending operation, including across Page visits. */
export async function runStudyOperation<T>(
  uid: string,
  sessionId: string,
  work: () => Promise<T>
): Promise<T | undefined> {
  const pending = store.getState().pendingOperations;
  if (isStudyOperationPending(pending, uid, sessionId)) return;
  const operation = { uid, sessionId };
  store.setState({ pendingOperations: [...pending, operation], operationSessionId: sessionId });
  try {
    return await work();
  } finally {
    store.setState((state) => ({
      pendingOperations: state.pendingOperations.filter((item) => item !== operation),
    }));
  }
}
