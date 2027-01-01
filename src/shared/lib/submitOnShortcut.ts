import type * as React from "react";

/** `aria-keyshortcuts` value for the submit button of a form that handles {@link submitOnShortcut}. */
export const submitShortcutKeys = "Control+Enter Meta+Enter";

/**
 * Tells whether a keydown belongs to an IME conversion, such as the Enter that confirms it or the Escape that cancels
 * it. Safari sends that keydown after compositionend, so isComposing is false there and only keyCode 229 marks it.
 */
export const isImeKeydown = (event: KeyboardEvent): boolean => event.isComposing || event.keyCode === 229;

/**
 * Tells whether a page shortcut key was pressed on its own. With Ctrl, Meta or Alt held it belongs to the browser or the
 * operating system.
 */
export const isBareKey = (event: KeyboardEvent, key: string): boolean =>
  event.key === key && !event.ctrlKey && !event.metaKey && !event.altKey;

/**
 * Saves a form on Ctrl+Enter or Cmd+Enter from one of its fields by clicking its submit button.
 */
export const submitOnShortcut = (event: React.KeyboardEvent<HTMLFormElement>): void => {
  if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.repeat) return;
  // Enter during IME composition confirms the conversion and must not save.
  if (isImeKeydown(event.nativeEvent)) return;
  const target = event.target;
  if (!(target instanceof Element) || !target.matches("input, textarea, select")) return;
  // A dialog rendered inside the form owns its own keys.
  if (target.closest("dialog") !== null) return;
  event.preventDefault();
  // click() does nothing on a disabled button, so the shortcut keeps the button's validation and saving guard.
  event.currentTarget.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
};
