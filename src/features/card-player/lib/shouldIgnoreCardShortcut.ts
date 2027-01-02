import { scrollsLongFront } from "./longFront";

const studyShortcutTextEntryTarget =
  "input:not([type]), input[type='text'], input[type='search'], input[type='email'], input[type='url'], input[type='tel'], input[type='password'], input[type='number'], input[type='date'], input[type='datetime-local'], input[type='month'], input[type='time'], input[type='week'], textarea, select";
const studyShortcutButtonTarget =
  "a[href], button, summary, input[type='button'], input[type='submit'], input[type='reset'], input[type='checkbox'], input[type='radio'], [role='button'], [role='link'], [role='switch'], [role='checkbox'], [role='radio'], [role='tab']";
const studyShortcutSliderTarget = "input[type='range'], [role='slider']";
const studyShortcutAnswerScrollTarget = "[data-study-answer-scroll], [data-study-front-scroll]";

const usesArrowKeys = (target: Element): boolean =>
  target.closest(studyShortcutSliderTarget) !== null ||
  // The same keys scroll a focused code block whose lines are wider than its box.
  (target instanceof HTMLPreElement && target.scrollWidth > target.clientWidth);

// A held key acts once, except where it scrolls a long front.
const isHeldKey = (event: KeyboardEvent): boolean => event.repeat && !scrollsLongFront(event.key);

// Held keys, browser shortcuts and an open Help stay with their own targets; reading mode keeps move keys inert.
export const shouldIgnoreCardShortcut = (
  event: KeyboardEvent,
  { helpOpen, reading }: { helpOpen: boolean; reading: boolean }
): boolean => {
  if (event.altKey || event.ctrlKey || event.metaKey || isHeldKey(event) || helpOpen) return true;
  if (reading && (event.key.startsWith("Arrow") || event.key === " ")) return true;
  if (!(event.target instanceof Element)) return false;
  if (event.target.closest(studyShortcutTextEntryTarget) !== null) return true;
  const editableTarget = event.target.closest("[contenteditable]");
  if (editableTarget !== null && editableTarget.getAttribute("contenteditable") !== "false") return true;
  if ((event.key === "Enter" || event.key === " ") && event.target.closest(studyShortcutButtonTarget) !== null) {
    return true;
  }
  if (event.key === " " && event.target.closest(studyShortcutAnswerScrollTarget) !== null) return true;
  return event.key.startsWith("Arrow") && usesArrowKeys(event.target);
};
