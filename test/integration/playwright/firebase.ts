import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import type { Auth } from "firebase/auth";

// Only query construction uses the SDK. The integration adapters supply all results.
export const auth = { currentUser: null } as Auth;
export const db = getFirestore(initializeApp({ projectId: "prepared-stores" }, "prepared-stores"));
export const isPersistentCacheUnavailable = () => false;
