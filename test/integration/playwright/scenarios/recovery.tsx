import { FirebaseError } from "firebase/app";
import { useEffect, useState } from "react";
import { AppErrorBoundary } from "@/app/error-boundary";
import { appRoutes } from "@/app/routes";
import { replaceAuthSession } from "@/entities/auth";
import { prepareApp, renderRoutes, io } from "../support";

export function authError() {
  replaceAuthSession({ status: "error", source: "auth", error: new Error("Identity refused") });
}

export function networkError() {
  replaceAuthSession({
    status: "error",
    source: "auth",
    error: new FirebaseError("auth/network-request-failed", "Firebase: Error (auth/network-request-failed)."),
  });
}

function InterruptedSettings() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const fail = () => setFailed(true);
    window.addEventListener("interrupted", fail);
    return () => window.removeEventListener("interrupted", fail);
  }, []);
  if (failed) throw new Error("Identity refused");
  return renderRoutes("/settings", [
    ...appRoutes,
    {
      path: "/failure",
      loader: () => {
        throw new Error("Identity refused");
      },
      errorElement: appRoutes[0]?.errorElement,
    },
  ]);
}
export function interrupt(reason: string) {
  if (reason === "authentication") authError();
  else if (reason === "render") window.dispatchEvent(new Event("interrupted"));
  else {
    history.pushState(null, "", "/failure");
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
}
// Chromium reports this error without a message.
export function storageFull() {
  replaceAuthSession({ status: "error", source: "firestore", error: new DOMException("", "QuotaExceededError") });
}
export default function scenario(params: URLSearchParams) {
  const variant = params.get("variant");
  prepareApp({ preferences: { language: params.get("locale") === "ja" ? "ja" : "en" } });
  if (variant === "storage")
    replaceAuthSession({ status: "error", source: "firestore", error: new Error("Storage unavailable") });
  if (variant === "waiting") replaceAuthSession({ status: "authenticating" });
  io.signInWithGoogle = () => Promise.reject(new Error("Declined"));
  return (
    <AppErrorBoundary>{variant === "settings" ? <InterruptedSettings /> : renderRoutes("/account")}</AppErrorBoundary>
  );
}
