import type { User } from "firebase/auth";
import { useEffect, useState } from "react";
import { clearStudySessions } from "@/entities/study-session";
import { replaceRemoteCards, replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { auth } from "../firebase";
import { provider } from "../sdk-auth";
import { cacheRead } from "../sdk-firestore";
import { subscriptions } from "../io";
import { prepareApp, renderRoutes, uid, deck, cards, session, io } from "../support";

const nextDeck = { ...deck, id: "next-deck", name: "Next owner's deck", uid: "next-user" };
const nextUser = { uid: nextDeck.uid, isAnonymous: false, providerData: [] } as unknown as User;
const accepted = Promise.withResolvers<void>();
function MountedApp() {
  const [active, setActive] = useState(true);
  useEffect(() => {
    const toggle = () => setActive((value) => !value);
    window.addEventListener("toggle-session", toggle);
    return () => window.removeEventListener("toggle-session", toggle);
  }, []);
  return active ? renderRoutes("/account") : <p>Session stopped</p>;
}
export function toggle() {
  window.dispatchEvent(new Event("toggle-session"));
}
export function deliverIdentity() {
  Object.assign(auth, { currentUser: nextUser });
  provider.receive?.(nextUser);
}
export function deliverData() {
  replaceRemoteDecks([nextDeck]);
  replaceRemoteCards([]);
  clearStudySessions();
  for (const ready of subscriptions) ready();
}
export function refuse() {
  cacheRead.reject(new Error("Pending writes could not be checked"));
}
export function navigate(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
export function accept() {
  cacheRead.resolve({ metadata: { hasPendingWrites: false } });
  accepted.resolve();
}
export default function scenario(params: URLSearchParams) {
  const linked = params.get("variant") === "linked";
  const current = { uid, isAnonymous: !linked, providerData: [] };
  Object.assign(auth, { currentUser: current });
  Object.assign(nextUser, { isAnonymous: linked });
  prepareApp({
    decks: [deck],
    cards,
    sessionsByDeckId: session(1),
    auth: { status: "authenticated", uid, isAnonymous: !linked, displayName: null },
    preferences: { loadSample: false },
  });
  async function change() {
    await provider.prepare?.(nextUser);
    await accepted.promise;
    deliverIdentity();
    return nextUser;
  }
  io.signInWithGoogle = change;
  io.signOutCurrentUser = async () => {
    await change();
  };
  return <MountedApp />;
}
