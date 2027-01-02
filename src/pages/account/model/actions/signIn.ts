import {
  authSessionStore,
  getAuthSession,
  getGoogleSignInFailure,
  signInWithGoogle,
  type GoogleSignInFailure,
} from "@/entities/auth";
import { showToast } from "@/shared/ui/toast";

import { accountPageStore as store } from "../store";

// A cancelled attempt was the user's choice, so it ends without a notification.
const failureMessageKeys: Readonly<Record<GoogleSignInFailure, string | null>> = {
  cancelled: null,
  popupBlocked: "account.toast.signInPopupBlocked",
  network: "account.toast.signInNetworkFailure",
  unknown: "account.toast.signInFailure",
};

const unlock = () => store.setState({ signIn: { pending: false } });

const unlockForGoogleAccount = (): boolean => {
  const session = getAuthSession();
  if (session.status !== "authenticated" || session.isAnonymous) return false;
  unlock();
  return true;
};

export async function signIn(): Promise<void> {
  // Acquire the synchronous store state before awaiting so duplicate actions cannot outrun React rendering.
  if (store.getState().signIn.pending) return;
  // Change only this operation so an auth transition can expose the opposite action without sharing its lock.
  store.setState({ signIn: { pending: true } });
  try {
    await signInWithGoogle();
    // Auth transitions can temporarily unmount the Account route, but a completed user action still owns its result.
    showToast({ messageKey: "account.toast.signInSuccess", tone: "success" });
  } catch (error) {
    // Auth transitions can temporarily unmount the Account route, but a failed user action still owns its result notification.
    const messageKey = failureMessageKeys[getGoogleSignInFailure(error)];
    if (messageKey !== null) showToast({ messageKey, tone: "error" });
    unlock();
    return;
  }
  // The session changes only after the linked account's data is ready. Until then Account still offers sign-in, and
  // Firebase refuses a second one because its user is no longer anonymous.
  if (unlockForGoogleAccount()) return;
  const stop = authSessionStore.subscribe(() => {
    if (unlockForGoogleAccount()) stop();
  });
}
