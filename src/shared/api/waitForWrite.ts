import { type DocumentReference, getDocFromCache } from "firebase/firestore";
import { auth } from "../firebase";
import { reportBackgroundWriteError } from "../lib/backgroundWriteError";

/**
 * Anonymous writes stay queued while the network is disabled, so their promise does not settle.
 * Firestore runs local operations in order: once a following cache read finishes, the write is
 * stored and survives a reload (an SDK behaviour guarded by DECK-MANAGEMENT-08). A write that the
 * cache cannot store rejects to the caller. Other users wait for the server.
 */
export async function waitForWrite(write: Promise<void>, reference: DocumentReference): Promise<void> {
  if (!auth.currentUser?.isAnonymous) return write;
  // The read only orders this wait after the write; it fails for a document that is not cached.
  await Promise.race([write, getDocFromCache(reference).catch(() => undefined)]);
  // Later failures have no waiting caller. Reporting earlier ones too would replace the caller's own error handling.
  void write.catch(reportBackgroundWriteError);
}
