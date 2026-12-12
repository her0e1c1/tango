import { isStudySessionChangePending, type StudyRun } from "@/entities/study-session";

export const studyRunKey = (uid: string, sessionId: string) => `${uid}/${sessionId}`;

export function getStudyRun(
  runs: Readonly<Record<string, StudyRun>>,
  uid: string,
  sessionId: string | undefined
): StudyRun | undefined {
  return sessionId === undefined ? undefined : runs[studyRunKey(uid, sessionId)];
}

export function isStudyOperationPending(
  runs: Readonly<Record<string, StudyRun>>,
  uid: string,
  sessionId: string | undefined
): boolean {
  return isStudySessionChangePending(getStudyRun(runs, uid, sessionId));
}
