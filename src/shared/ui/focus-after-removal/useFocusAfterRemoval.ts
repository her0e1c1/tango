import * as React from "react";

import { focusableElementSelector } from "../../lib/focusableElementSelector";

/**
 * Keeps keyboard focus in a list when the row that held it is removed, for example by deleting it. Focus moves to the
 * next control of the list, then to the one before, and to the fallback once the list is empty.
 * Returns the focus handler of the element around the rows. Call the hook in a component that outlives the last row.
 */
export const useFocusAfterRemoval = (fallbackRef: React.RefObject<HTMLElement | null>) => {
  // The last focused control of the list, followed by the others from the closest one.
  const controlsRef = React.useRef<HTMLElement[]>([]);

  // A saved deletion can remove the row before or after its dialog closes, so check after every update.
  React.useEffect(() => {
    const [focused, ...others] = controlsRef.current;
    if (focused === undefined || focused.isConnected || document.activeElement !== document.body) return;
    const target = others.find((control) => control.isConnected) ?? fallbackRef.current;
    target?.focus({ preventScroll: true });
  });

  return (event: React.FocusEvent<HTMLElement>) => {
    // Closing a menu also removes the focused item, so the button that opened the menu stands for it.
    if (event.target.getAttribute("role") === "menuitem") return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusableElementSelector));
    const index = controls.indexOf(event.target);
    controlsRef.current = [event.target, ...controls.slice(index + 1), ...controls.slice(0, index).reverse()];
  };
};
