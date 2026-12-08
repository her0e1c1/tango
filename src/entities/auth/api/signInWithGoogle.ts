import { FirebaseError } from "firebase/app";
import { GoogleAuthProvider, linkWithPopup, signInWithCredential, type User, type UserCredential } from "firebase/auth";

import { auth } from "@/shared/firebase";

/** Why a Google sign-in attempt ended without a signed-in user. */
export type GoogleSignInFailure = "cancelled" | "popupBlocked" | "network" | "unknown";

const failuresByCode: Readonly<Partial<Record<string, GoogleSignInFailure>>> = {
  // The user closed the popup, declined Google's consent screen, or a newer popup request replaced this one.
  "auth/popup-closed-by-user": "cancelled",
  "auth/user-cancelled": "cancelled",
  "auth/cancelled-popup-request": "cancelled",
  "auth/popup-blocked": "popupBlocked",
  "auth/network-request-failed": "network",
};

/** Classifies an error thrown by `signInWithGoogle`. */
export const getGoogleSignInFailure = (error: unknown): GoogleSignInFailure => {
  const failure = error instanceof FirebaseError ? failuresByCode[error.code] : undefined;
  // Offline, Firebase cannot load Google's sign-in script and reports `auth/internal-error` instead of a network error.
  return failure ?? (navigator.onLine ? "unknown" : "network");
};

export const signInWithGoogle = async (): Promise<User> => {
  const { currentUser } = auth;
  if (!currentUser?.isAnonymous) throw new Error("Anonymous user is required before Google sign-in");

  let result: UserCredential;
  try {
    result = await linkWithPopup(currentUser, new GoogleAuthProvider());
  } catch (error) {
    if (!(error instanceof FirebaseError) || error.code !== "auth/credential-already-in-use") throw error;

    // Fall back to signing in directly if linking fails because the Google account is already registered.
    const credential = GoogleAuthProvider.credentialFromError(error);
    if (credential == null) throw error;

    result = await signInWithCredential(auth, credential);
  }

  return result.user;
};
