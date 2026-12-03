import { type DocumentReference, getDocFromCache } from "firebase/firestore";

/**
 * Anonymous writes stay queued while the network is disabled, so their promise does not settle.
 * Firestore runs local operations in order: once a following cache read finishes, the write is
 * stored and survives a reload. A write that the cache cannot store still rejects.
 */
export async function waitForLocalWrite(write: Promise<void>, reference: DocumentReference): Promise<void> {
  void write.catch(globalThis.reportError);
  // The read only orders this wait after the write; it fails for a document that is not cached.
  await Promise.race([write, getDocFromCache(reference).catch(() => undefined)]);
}
