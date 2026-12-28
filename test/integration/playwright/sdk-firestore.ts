export {
  Timestamp,
  collection,
  connectFirestoreEmulator,
  doc,
  documentId,
  getDocFromCache,
  getFirestore,
  initializeFirestore,
  limit,
  onSnapshot,
  orderBy,
  persistentLocalCache,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "@firebase/firestore";
export type {
  Firestore,
  QueryDocumentSnapshot,
  QuerySnapshot,
  WriteBatch,
} from "@firebase/firestore";

export const disableNetwork: typeof import("@firebase/firestore").disableNetwork = async () => undefined;
export const enableNetwork: typeof import("@firebase/firestore").enableNetwork = async () => undefined;

// Account switching checks the local write queue before accepting a new identity.
export const cacheRead = Promise.withResolvers<{ metadata: { hasPendingWrites: boolean } }>();
export const getDocsFromCache = () => cacheRead.promise;
