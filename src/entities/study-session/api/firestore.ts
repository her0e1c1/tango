import {
  onSnapshot,
  collection,
  doc,
  serverTimestamp,
  query,
  Timestamp,
  updateDoc,
  setDoc,
  where,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { FirebaseError } from "firebase/app";
import { waitForWrite } from "@/shared/api";
import { db } from "@/shared/firebase";
import { toError } from "@/shared/lib/toError";
import { applyStudySessionSnapshot } from "../model/store";
import { getStudyHistory, nextStudySessionCreation } from "../model/rules";
import { studySessionSchema } from "../model/schema";
import type { StudySession, StudySessionSnapshot, StudyHistoryRecord, StudyHistoryPeriod } from "../model/types";
import { parseStudySessionDocument, toStudySessionDocument, toStudySessionWrite } from "./document";
import { getAuthUid } from "@/entities/auth/@x/study-session";
import { setStudySessionSyncError, getStudySession, studySessionStore, setStudySessionOwner } from "../model/store";

async function createStudySession(session: StudySession, previous: StudySession | undefined): Promise<void> {
  const value = studySessionSchema.parse(session);
  const reference = doc(db, "studySession", value.sessionId);
  const now = Timestamp.now();
  if (previous && previous.remote.uid !== value.remote.uid) throw new Error("Study session owner changed");
  const write = setDoc(reference, {
    ...toStudySessionDocument(value),
    endedAt: null,
    endReason: null,
    createdAt: Timestamp.fromMillis(value.remote.createdAt ?? now.toMillis()),
    updatedAt: serverTimestamp(),
  });
  await waitForWrite(write, reference);
  if (previous) await abandonPreviousSession(previous, now);
}

// The previous run is abandoned only after the new run is saved, so a failed start leaves it unchanged. Another
// device may already have ended it, and Rules then reject this write; as a separate write, that rejection cannot
// discard the new run or the progress saved on it.
async function abandonPreviousSession(previous: StudySession, endedAt: Timestamp): Promise<void> {
  const reference = doc(db, "studySession", previous.sessionId);
  const write = updateDoc(reference, { endReason: "abandoned", endedAt, updatedAt: serverTimestamp() }).catch(
    (error: unknown) => {
      if (!(error instanceof FirebaseError && error.code === "permission-denied")) throw error;
    }
  );
  await waitForWrite(write, reference);
}

async function updateStudySession(session: StudySession, endReason: StudySessionSnapshot["endReason"]): Promise<void> {
  const value = studySessionSchema.parse(session);
  const reference = doc(db, "studySession", value.sessionId);
  // Progress never writes active lifecycle fields; a delayed update cannot reopen an ended run.
  const write = updateDoc(reference, {
    ...(endReason === "abandoned" ? {} : { currentIndex: value.currentIndex }),
    ...(endReason === null ? {} : { endReason, endedAt: Timestamp.now() }),
    lastStudiedAt: Date.now(),
    updatedAt: serverTimestamp(),
  });
  await waitForWrite(write, reference);
}

// Firestore ends a listener after it reports an error, so the failed owner's listener is reopened only on request.
let reopenFailedSessions: (() => void) | undefined;

export function subscribeStudySessions(uid: string, onError: (error: Error) => void, onReady?: () => void): () => void {
  setStudySessionOwner(uid);
  const reportError = (error: Error) => {
    if (studySessionStore.getState().ownerUid !== uid) return;
    reopenFailedSessions = reopen;
    setStudySessionSyncError(error);
    onError(error);
  };
  const listen = () => {
    // Every position update delivers the whole history again, so only changed documents are read and validated.
    const received = new Map<string, StudySessionSnapshot | null>();
    const read = (item: QueryDocumentSnapshot) => {
      const unchanged = received.get(item.id);
      if (unchanged !== undefined) return unchanged;
      const document = parseStudySessionDocument(item.data({ serverTimestamps: "estimate" }));
      const value = document ? toStudySessionWrite(item.id, document) : null;
      received.set(item.id, value);
      return value;
    };
    return onSnapshot(
      query(collection(db, "studySession"), where("uid", "==", uid)),
      { includeMetadataChanges: true },
      (snapshot) => {
        try {
          for (const change of snapshot.docChanges({ includeMetadataChanges: true })) received.delete(change.doc.id);
          const values = snapshot.docs.map(read);
          applyStudySessionSnapshot(uid, { values, fromCache: snapshot.metadata.fromCache });
          onReady?.();
        } catch (error) {
          reportError(toError(error));
        }
      },
      reportError
    );
  };
  let stopListener = listen();
  function reopen() {
    reopenFailedSessions = undefined;
    stopListener();
    setStudySessionOwner(uid);
    stopListener = listen();
  }
  return () => {
    if (reopenFailedSessions === reopen) reopenFailedSessions = undefined;
    stopListener();
  };
}

export function retryStudySessionSync(): void {
  reopenFailedSessions?.();
}

export async function writeStudySessionPosition(session: StudySession, targetIndex: number) {
  const completed = targetIndex === session.cardOrderIds.length;
  const currentIndex = completed ? targetIndex - 1 : targetIndex;
  const endReason = completed ? "completed" : null;
  const reference = doc(db, "studySession", session.sessionId);
  const write = updateDoc(reference, {
    currentIndex,
    ...(completed ? { endReason, endedAt: Timestamp.fromMillis(session.lastStudiedAt) } : {}),
    lastStudiedAt: session.lastStudiedAt,
    updatedAt: serverTimestamp(),
  });
  await waitForWrite(write, reference);
  return { session: { ...session, currentIndex }, endReason };
}

export function subscribeStudyHistory(
  {
    uid,
    period,
    deckId,
    metric,
  }: { uid: string; period: StudyHistoryPeriod; deckId: string | null; metric: "started" | "completed" },
  onRecords: (records: StudyHistoryRecord[], fromCache: boolean) => void,
  onError: (error: Error) => void
): () => void {
  const receive = () => {
    const state = studySessionStore.getState();
    if (state.ownerUid !== uid || state.remoteLoading) return;
    if (state.syncError) {
      onError(state.syncError);
      return;
    }
    onRecords(getStudyHistory(state.history, period, deckId, metric), state.fromCache);
  };
  const stopStore = studySessionStore.subscribe(receive);
  receive();
  return stopStore;
}

function requireOwner(session: StudySession): void {
  if (session.remote.uid !== getAuthUid()) throw new Error("Study session owner changed");
}

export async function startStudy({
  deckId,
  cardOrderIds,
  uid,
  now = Date.now(),
}: {
  deckId: string;
  cardOrderIds: string[];
  uid: string;
  now?: number;
}): Promise<string | undefined> {
  if (!uid || uid !== getAuthUid()) throw new Error("Study session owner changed");
  const previous = getStudySession(deckId);
  if (previous) requireOwner(previous);
  const session: StudySession = {
    sessionId: crypto.getRandomValues(new Uint32Array(4)).join("-"),
    deckId,
    cardOrderIds: [...cardOrderIds],
    currentIndex: 0,
    lastStudiedAt: now,
    remote: {
      uid,
      startedAt: now,
      createdAt: nextStudySessionCreation(studySessionStore.getState().history, deckId, now),
    },
  };
  if (session.cardOrderIds.length === 0) return;
  await createStudySession(session, previous);
  return session.sessionId;
}

export async function setStudySessionIndex(deckId: string, currentIndex: number): Promise<boolean> {
  const session = getStudySession(deckId);
  if (
    !(session && Number.isInteger(currentIndex)) ||
    currentIndex <= session.currentIndex ||
    currentIndex >= session.cardOrderIds.length
  )
    return false;
  requireOwner(session);
  await updateStudySession({ ...session, currentIndex }, null);
  return true;
}

export async function abandonStudySession(deckId: string): Promise<void> {
  const session = getStudySession(deckId);
  if (!session) return;
  requireOwner(session);
  await updateStudySession(session, "abandoned");
}

export async function touchStudySession(deckId: string): Promise<void> {
  const session = getStudySession(deckId);
  if (!session) return;
  requireOwner(session);
  const reference = doc(db, "studySession", session.sessionId);
  const write = updateDoc(reference, {
    lastStudiedAt: Date.now(),
    updatedAt: serverTimestamp(),
  });
  await waitForWrite(write, reference);
}
