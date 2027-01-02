import { useLayoutEffect } from "react";
import { RouteFeedback } from "@/shared/ui/route-feedback";
import { getRecoveryMessages } from "../i18n/resources";

export function StorageBlockedFallback() {
  // The saved language cannot be read either, so follow the browser's language.
  const messages = getRecoveryMessages();
  useLayoutEffect(() => {
    document.documentElement.lang = messages.language;
  }, [messages.language]);
  return (
    <RouteFeedback
      title={messages.storageBlocked}
      description={messages.storageBlockedDescription}
      tone="error"
      primaryAction={{ label: messages.reload, onClick: () => window.location.reload() }}
    />
  );
}
