// Browsers scroll this far for one arrow key press.
const arrowScrollSteps: Partial<Record<string, number>> = { ArrowUp: -40, ArrowDown: 40 };

/** A front taller than its surface is read by scrolling, so vertical swipes and arrow keys do not rate it. */
export const isLongFront = (surface: Element): boolean => surface.scrollHeight > surface.clientHeight;

const findLongFront = (): Element | null => {
  // Only a front outside view mode is marked: view mode focuses its own surface, and the answer is never rated by these keys.
  const surface = document.querySelector("[data-study-front]");
  return surface !== null && isLongFront(surface) ? surface : null;
};

export const scrollsLongFront = (key: string): boolean =>
  Object.hasOwn(arrowScrollSteps, key) && findLongFront() !== null;

/** Scrolls a long front for a vertical arrow key, wherever the focus is, and tells whether there was one to scroll. */
export const scrollLongFront = (event: KeyboardEvent): boolean => {
  const step = arrowScrollSteps[event.key];
  const front = findLongFront();
  if (step === undefined || front === null) return false;
  event.preventDefault();
  front.scrollTop += step;
  return true;
};
