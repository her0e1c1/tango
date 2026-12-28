/** Initializes the Firestore emulator before exposing it to adapter integration tests. */

import { initializeApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

initializeApp({
  projectId: "test",
});

export const testDb = getFirestore();
const host = import.meta.env.VITE_DB_HOST;
const port = Number.parseInt(import.meta.env.VITE_DB_PORT, 10);
connectFirestoreEmulator(testDb, host, port, {
  mockUserToken: { user_id: "uid", firebase: { sign_in_provider: "google.com", identities: {} } },
});

/** Bypasses the Rules, to seed documents saved before the current Rules existed. */
export const adminDb = getFirestore(initializeApp({ projectId: "test" }, "admin"));
connectFirestoreEmulator(adminDb, host, port, { mockUserToken: "owner" });
