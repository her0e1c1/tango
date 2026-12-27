import type { User } from "@firebase/auth";
export {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  linkWithPopup,
  signInAnonymously,
  signInWithCredential,
  signOut,
} from "@firebase/auth";
export type {
  Auth,
  User,
  UserCredential,
} from "@firebase/auth";

type Preparation = Parameters<typeof import("@firebase/auth").beforeAuthStateChanged>[1];
export const provider: {
  prepare?: Preparation;
  receive?: (user: User | null) => void;
} = {};
export const beforeAuthStateChanged: typeof import("@firebase/auth").beforeAuthStateChanged = (_auth, callback) => {
  provider.prepare = callback;
  return () => {
    delete provider.prepare;
  };
};
export const onIdTokenChanged: typeof import("@firebase/auth").onIdTokenChanged = (_auth, callback) => {
  if (typeof callback === "function") provider.receive = callback;
  return () => {
    delete provider.receive;
  };
};
