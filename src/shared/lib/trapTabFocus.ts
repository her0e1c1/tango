/**
 * Keeps Tab and Shift+Tab cycling inside a modal by wrapping focus between its first and last focusable elements.
 */
export const trapTabFocus = (
  event: Pick<KeyboardEvent, "shiftKey" | "preventDefault">,
  focusable: readonly HTMLElement[]
): void => {
  const [first] = focusable;
  const last = focusable.at(-1);
  if (first === undefined || last === undefined) {
    event.preventDefault();
    return;
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
};
