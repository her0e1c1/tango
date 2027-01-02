import {
  authSessionStore,
  getAuthSession,
  getAuthUid,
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

// The linked account is shown only after its data is ready. Until then Account still offers sign-in, and Firebase
// refuses a second one because its user is no longer anonymous. Any other session, such as an error, ends the wait.
function waitWhileAnonymousIsShown(uid: string): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  const check = () => {
    const session = getAuthSession();
    if (session.status !== "authenticated" || !session.isAnonymous || session.uid !== uid) resolve();
  };
  const stop = authSessionStore.subscribe(check);
  check();
  return promise.finally(stop);
}

export async function signIn(): Promise<void> {
  // Acquire the synchronous store state before awaiting so duplicate actions cannot outrun React rendering.
  if (store.getState().signIn.pending) return;
  // Change only this operation so an auth transition can expose the opposite action without sharing its lock.
  store.setState({ signIn: { pending: true } });
  const uid = getAuthUid();
  try {
    await signInWithGoogle();
    // Auth transitions can temporarily unmount the Account route, but a completed user action still owns its result.
    showToast({ messageKey: "account.toast.signInSuccess", tone: "success" });
    await waitWhileAnonymousIsShown(uid);
  } catch (error) {
    // Auth transitions can temporarily unmount the Account route, but a failed user action still owns its result notification.
    const messageKey = failureMessageKeys[getGoogleSignInFailure(error)];
    if (messageKey !== null) showToast({ messageKey, tone: "error" });
  } finally {
    store.setState({ signIn: { pending: false } });
  }
}
