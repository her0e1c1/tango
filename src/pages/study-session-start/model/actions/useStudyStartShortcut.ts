import { useKey } from "react-use";

import { shouldIgnoreCardShortcut } from "@/features/card-player";

export function useStudyStartShortcut(
  start: () => void,
  { saving, cardCount }: { saving: boolean; cardCount: number }
): void {
  const startFromEnter = (event: KeyboardEvent) => {
    if (saving || cardCount === 0) return;
    // Share the study screen's rules for focused controls, held keys and browser shortcuts.
    if (shouldIgnoreCardShortcut(event, { helpOpen: false, reading: false })) return;
    // Those rules let Enter through on sliders, but here it would start a session while the card limit is being set.
    if (event.target instanceof Element && event.target.closest("input[type='range']") !== null) return;
    start();
  };
  useKey("Enter", startFromEnter, {}, [startFromEnter]);
}
