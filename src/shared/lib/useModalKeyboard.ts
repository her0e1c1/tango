import { isImeKeydown } from "./submitOnShortcut";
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
      // Escape during IME composition cancels the conversion and must not close the modal.
      if (!isImeKeydown(event)) onEscape(event);
    } else if (event.key === "Tab") {
      const candidates = dialogRef.current?.querySelectorAll<HTMLElement>(focusableElementSelector) ?? [];
      // Tab skips a control such as an unselected tab, so the loop must not start or end there.
      trapTabFocus(
        event,
        Array.from(candidates).filter((element) => element.tabIndex >= 0)
      );
    }
  });

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    dialog.addEventListener("keydown", handleKeyDown);
    return () => dialog.removeEventListener("keydown", handleKeyDown);
  }, [dialogRef]);
};
