/** Initializes the Firestore emulator before exposing it to adapter integration tests. */

import { initializeApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator, doc, setDoc, type DocumentData } from "firebase/firestore";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";

initializeApp({
  projectId: "test",
});

export const testDb = getFirestore();
connectFirestoreEmulator(testDb, import.meta.env.VITE_DB_HOST, Number.parseInt(import.meta.env.VITE_DB_PORT, 10), {
  mockUserToken: { user_id: "uid", firebase: { sign_in_provider: "google.com", identities: {} } },
});

/** Saves a document that the current Rules reject, such as one written before they existed. */
export async function seedWithoutRules(collection: string, id: string, data: DocumentData): Promise<void> {
  const environment = await initializeTestEnvironment({
    projectId: "test",
    firestore: { host: import.meta.env.VITE_DB_HOST, port: Number.parseInt(import.meta.env.VITE_DB_PORT, 10) },
  });
  try {
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), collection, id), data);
    });
  } finally {
    await environment.cleanup();
  }
}
