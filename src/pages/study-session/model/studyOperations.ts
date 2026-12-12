import { createActor } from "xstate";
import { studyOperationMachine } from "@/entities/study-session";
import { studySessionPageStore as store } from "./store";

export const studyOperationKey = (uid: string, sessionId: string) => JSON.stringify([uid, sessionId]);

export function isStudyOperationPending(uid: string, sessionId: string | undefined): boolean {
  if (sessionId === undefined) return false;
  return store.getState().operations[studyOperationKey(uid, sessionId)]?.getSnapshot().matches("pending") ?? false;
}

/** Runs `work` as the only pending operation of the session, or returns undefined without running it. */
export async function runStudyOperation<T>(
  uid: string,
  sessionId: string,
  work: () => Promise<T>
): Promise<T | undefined> {
  const key = studyOperationKey(uid, sessionId);
  const actor = store.getState().operations[key] ?? createActor(studyOperationMachine).start();
  if (!actor.getSnapshot().can({ type: "START" })) return undefined;
  actor.send({ type: "START" });
  store.setState((state) => ({
    operations: { ...state.operations, [key]: actor },
    operationSessionId: sessionId,
  }));
  try {
    return await work();
  } finally {
    actor.send({ type: "SETTLE" });
    store.setState(({ operations: { [key]: current, ...rest } }) => (current === actor ? { operations: rest } : {}));
    actor.stop();
  }
}
