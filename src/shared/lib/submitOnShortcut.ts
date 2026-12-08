import type * as React from "react";

/** `aria-keyshortcuts` value for the submit button of a form that handles {@link submitOnShortcut}. */
export const submitShortcutKeys = "Control+Enter Meta+Enter";

/**
 * Saves a form on Ctrl+Enter or Cmd+Enter from one of its fields by clicking its submit button.
 */
export const submitOnShortcut = (event: React.KeyboardEvent<HTMLFormElement>): void => {
  if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.repeat) return;
  // Enter during IME composition confirms the conversion and must not save. Safari sends that keydown after
  // compositionend, so isComposing is false there and only keyCode 229 marks it.
  if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
  const target = event.target;
  if (!(target instanceof Element) || !target.matches("input, textarea, select")) return;
  // A dialog rendered inside the form owns its own keys.
  if (target.closest('[role="dialog"], [role="alertdialog"]') !== null) return;
  event.preventDefault();
  // click() does nothing on a disabled button, so the shortcut keeps the button's validation and saving guard.
  event.currentTarget.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
};
