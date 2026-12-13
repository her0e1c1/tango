const textEntryTarget =
  "input:not([type]), input[type='text'], input[type='search'], input[type='email'], input[type='url'], input[type='tel'], input[type='password'], input[type='number'], input[type='date'], input[type='datetime-local'], input[type='month'], input[type='time'], input[type='week'], textarea, select";
const buttonTarget =
  "a[href], button, summary, input[type='button'], input[type='submit'], input[type='reset'], input[type='checkbox'], input[type='radio'], [role='button'], [role='link'], [role='switch'], [role='checkbox'], [role='radio'], [role='tab']";
const sliderTarget = "input[type='range'], [role='slider']";
const answerScrollTarget = "[data-study-answer-scroll], [data-study-front-scroll]";

// Native editing and activation keys take precedence, while unrelated card shortcuts remain
// available after a user moves focus into the card or floating controls.
const isNativeKeyTarget = (event: KeyboardEvent): boolean => {
  if (!(event.target instanceof Element)) return false;
  if (event.target.closest(textEntryTarget) !== null) return true;
  const editableTarget = event.target.closest("[contenteditable]");
  if (editableTarget !== null && editableTarget.getAttribute("contenteditable") !== "false") return true;
  if ((event.key === "Enter" || event.key === " ") && event.target.closest(buttonTarget) !== null) {
    return true;
  }
  if (event.key === " " && event.target.closest(answerScrollTarget) !== null) return true;
  return event.key.startsWith("Arrow") && event.target.closest(sliderTarget) !== null;
};

// Card shortcuts are single presses; held keys and browser shortcuts stay with their native targets.
// A modal Help surface owns every key while open, and reading mode keeps move keys from leaving the front.
export const shouldIgnoreCardShortcut = (
  event: KeyboardEvent,
  { helpOpen, reading }: { helpOpen: boolean; reading: boolean }
): boolean =>
  event.altKey ||
  event.ctrlKey ||
  event.metaKey ||
  event.repeat ||
  helpOpen ||
  isNativeKeyTarget(event) ||
  (reading && (event.key.startsWith("Arrow") || event.key === " "));
