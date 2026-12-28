import { disableNetwork as stopNetwork, type Firestore } from "@firebase/firestore";
import { beforeAuthStateChanged, getAuth, signInAnonymously } from "@firebase/auth";

export {
  Timestamp,
  collection,
  connectFirestoreEmulator,
  doc,
  documentId,
  enableNetwork,
  getDocFromCache,
  getDocsFromCache,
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
export type { DocumentReference, QueryDocumentSnapshot, QuerySnapshot } from "@firebase/firestore";

let pendingStop: ReturnType<typeof Promise.withResolvers<void>> | undefined;
let stopped = false;

const sdk = {
  deferNetworkStop() {
    pendingStop = Promise.withResolvers<void>();
    stopped = false;
  },
  networkStopPending() {
    return stopped;
  },
  releaseNetworkStop() {
    pendingStop?.resolve();
    pendingStop = undefined;
  },
  failNetworkStop() {
    pendingStop?.reject(new Error("E2E network-stop failure"));
    pendingStop = undefined;
  },
  refuseNextAuthChange() {
    const stop = beforeAuthStateChanged(getAuth(), () => {
      stop();
      throw new Error("E2E interrupted account change");
    });
  },
  async startAnonymousIdentity() {
    await signInAnonymously(getAuth());
  },
};

declare global {
  interface Window {
    __tangoE2ESdk: typeof sdk;
  }
}

// This facade is included only by the E2E Vite configuration. All unselected SDK operations stay real.
window.__tangoE2ESdk = sdk;

export async function disableNetwork(firestore: Firestore): Promise<void> {
  if (pendingStop && !stopped) {
    stopped = true;
    await pendingStop.promise;
  }
  await stopNetwork(firestore);
}
