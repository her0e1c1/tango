const studyShortcutTextEntryTarget =
  "input:not([type]), input[type='text'], input[type='search'], input[type='email'], input[type='url'], input[type='tel'], input[type='password'], input[type='number'], input[type='date'], input[type='datetime-local'], input[type='month'], input[type='time'], input[type='week'], textarea, select";
const studyShortcutButtonTarget =
  "a[href], button, summary, input[type='button'], input[type='submit'], input[type='reset'], input[type='checkbox'], input[type='radio'], [role='button'], [role='link'], [role='switch'], [role='checkbox'], [role='radio'], [role='tab']";
const studyShortcutSliderTarget = "input[type='range'], [role='slider']";
const studyShortcutAnswerScrollTarget = "[data-study-answer-scroll], [data-study-front-scroll]";

// The content that scrolls sideways in a box of its own: code, a table, a formula, or a text around a wide inline one.
const studyShortcutWideContentTarget = "pre, table, .katex-display, .markdown-body";

const usesArrowKeys = (target: Element): boolean =>
  target.closest(studyShortcutSliderTarget) !== null ||
  // The same keys scroll focused content that is wider than its box.
  (target.matches(studyShortcutWideContentTarget) && target.scrollWidth > target.clientWidth);

// Held keys, browser shortcuts and an open Help stay with their own targets; reading mode keeps move keys inert.
export const shouldIgnoreCardShortcut = (
  event: KeyboardEvent,
  { helpOpen, reading }: { helpOpen: boolean; reading: boolean }
): boolean => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || helpOpen) return true;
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
