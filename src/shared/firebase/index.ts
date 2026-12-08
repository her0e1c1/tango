/**
 * @file Creates the Firebase services used by authentication and Firestore adapters.
 * Initialization is kept here so the rest of the application can reuse one configured service
 * instance.
 */

import { initializeApp, onLog } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache } from "firebase/firestore";

let persistentCacheUnavailable = false;
// When the persistent cache cannot open, for example because another tab holds it, Firestore only logs this
// warning and keeps going on a memory cache, so nothing written in this tab survives a reload.
onLog(
  ({ type, message }) => {
    if (type === "@firebase/firestore" && message.includes("Falling back to memory cache")) {
      persistentCacheUnavailable = true;
    }
  },
  { level: "warn" }
);

/** Final once the first Firestore operation settles, because Firestore opens its cache for that operation. */
export const isPersistentCacheUnavailable = () => persistentCacheUnavailable;

const projectId = import.meta.env.VITE_PROJECT_ID;
const apiKey = import.meta.env.VITE_WEB_API_KEY;

const app = initializeApp({
  apiKey,
  projectId,
  authDomain: `${projectId}.firebaseapp.com`,
  databaseURL: `https://${projectId}.firebaseio.com`,
  storageBucket: `${projectId}.appspot.com`,
});
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache(),
});

// E2E serves a production bundle for parallel-run performance, but its isolated build must still target emulators.
const useFirebaseEmulators = import.meta.env.DEV || import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true";
const authHost = import.meta.env.VITE_AUTH_HOST;
const authPort = import.meta.env.VITE_AUTH_PORT;
if (useFirebaseEmulators && authHost && authPort) {
  connectAuthEmulator(auth, `http://${authHost}:${authPort}`);
}

const dbHost = import.meta.env.VITE_DB_HOST;
const dbPort = import.meta.env.VITE_DB_PORT;
if (useFirebaseEmulators && dbHost && dbPort) {
  connectFirestoreEmulator(db, dbHost, Number.parseInt(dbPort, 10));
}
