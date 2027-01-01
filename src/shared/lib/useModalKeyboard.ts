import * as React from "react";

import { focusableElementSelector } from "./focusableElementSelector";
import { trapTabFocus } from "./trapTabFocus";

/**
 * Closes a modal on Escape and keeps Tab focus inside it while it is mounted.
 */
export const useModalKeyboard = (
  dialogRef: React.RefObject<HTMLElement | null>,
  onEscape: (event: KeyboardEvent) => void
): void => {
  const handleKeyDown = React.useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") {
      // Preventing the key also keeps the browser from requesting to close a native dialog.
      event.preventDefault();
      // Escape during IME composition cancels the conversion and must not close the modal. Safari sends that keydown
      // after compositionend, so isComposing is false there and only keyCode 229 marks it.
      if (!event.isComposing && event.keyCode !== 229) onEscape(event);
    } else if (event.key === "Tab") {
      trapTabFocus(event, Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(focusableElementSelector) ?? []));
    }
  });

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    dialog.addEventListener("keydown", handleKeyDown);
    return () => dialog.removeEventListener("keydown", handleKeyDown);
  }, [dialogRef]);
};
