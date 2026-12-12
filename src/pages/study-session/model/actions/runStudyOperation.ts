import {
  claimStudySessionChange,
  createStudyRun,
  settleStudySessionChange,
  type StudyCommand,
  type StudySession,
} from "@/entities/study-session";
import { studySessionPageStore as store } from "../store";
import { getStudyRun, studyRunKey } from "../queries/isStudyOperationPending";

/**
 * Runs work as the run's only pending change, including across Page visits. Resolves undefined when the
 * run rejects the command; rejects when the work fails.
 */
export async function runStudyOperation<T>(
  uid: string,
  session: StudySession,
  command: StudyCommand,
  work: () => Promise<T>
): Promise<{ value: T } | undefined> {
  const run = getStudyRun(store.getState().studyRuns, uid, session.sessionId) ?? createStudyRun();
  if (!claimStudySessionChange(run, session, command)) return;
  store.setState((state) => ({
    studyRuns: { ...state.studyRuns, [studyRunKey(uid, session.sessionId)]: run },
    operationSessionId: session.sessionId,
  }));
  try {
    const value = await work();
    settleStudySessionChange(run, true);
    return { value };
  } catch (error) {
    settleStudySessionChange(run, false);
    throw error;
  } finally {
    // The actor changes in place; a new record lets subscribers see the settled run.
    store.setState((state) => ({ studyRuns: { ...state.studyRuns } }));
  }
}
