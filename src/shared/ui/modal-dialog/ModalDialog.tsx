import cx from "classnames";
import * as React from "react";

import { useModalKeyboard } from "../../lib/useModalKeyboard";
import { useToastModalFocusTarget } from "../toast";

interface ModalDialogProps extends Omit<React.ComponentPropsWithoutRef<"dialog">, "open" | "onCancel"> {
  initialFocusRef: React.RefObject<HTMLElement | null>;
  /** Receives Toast focus restoration while the dialog is open. Defaults to `initialFocusRef`. */
  toastFocusFallbackRef?: React.RefObject<HTMLElement | null>;
  /** Handles Escape and other browser close requests; the caller decides whether to unmount the dialog. */
  onCancel: (event: Event) => void;
  /** Restores focus after closing. Defaults to the element focused before opening. */
  restoreFocus?: () => void;
}

/** Native modal dialog that is open for as long as it is mounted. */
export const ModalDialog: React.FC<ModalDialogProps> = ({
  initialFocusRef,
  toastFocusFallbackRef = initialFocusRef,
  onCancel,
  restoreFocus,
  className,
  children,
  ...dialogProps
}) => {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const previouslyFocusedRef = React.useRef<HTMLElement | null>(null);
  const restoreFocusAfterClose = React.useEffectEvent(() => {
    const previouslyFocused = previouslyFocusedRef.current;
    if (restoreFocus !== undefined) restoreFocus();
    else if (previouslyFocused?.isConnected) previouslyFocused.focus();
  });
  useToastModalFocusTarget(dialogRef, toastFocusFallbackRef);

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    previouslyFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // A modal dialog blocks interaction with the page but not its scrolling.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    initialFocusRef.current?.focus();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [initialFocusRef]);

  // Restoring after the closing commit's DOM updates lets the focus return to a trigger they re-enable.
  React.useEffect(() => () => restoreFocusAfterClose(), []);

  // A native modal still lets Tab reach browser UI. Handling Escape on keydown lets callers stop it before page
  // key handlers, and preventing it suppresses the native cancel event.
  useModalKeyboard(dialogRef, onCancel);

  return (
    <dialog
      ref={dialogRef}
      {...dialogProps}
      // Tailwind Preflight zeroes every margin, which removes the browser's auto margin that centers a modal.
      className={cx("m-auto", className)}
      onCancel={(event) => {
        // Keep the mounted state as the only source of openness.
        event.preventDefault();
        onCancel(event.nativeEvent);
      }}
    >
      {children}
    </dialog>
  );
};
