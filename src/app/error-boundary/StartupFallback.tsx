import { useLayoutEffect } from "react";
import { RouteFeedback } from "@/shared/ui/route-feedback";
import { getRecoveryMessages } from "../i18n/resources";

export function StartupFallback() {
  const messages = getRecoveryMessages();
  useLayoutEffect(() => {
    // Do not change the recovery language before preferences are available.
    document.documentElement.lang = messages.language;
  }, [messages.language]);
  return <RouteFeedback title={messages.starting} tone="loading" />;
}
