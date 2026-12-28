import { useKey } from "react-use";

import { shouldIgnoreCardShortcut } from "@/features/card-player";

export function useStudyStartShortcut(
  start: () => void,
  { saving, cardCount }: { saving: boolean; cardCount: number }
): void {
  const startFromEnter = (event: KeyboardEvent) => {
    if (saving || cardCount === 0) return;
    // Share the study screen's rules so focused controls, held keys and browser shortcuts never start a session.
    if (shouldIgnoreCardShortcut(event, { helpOpen: false, reading: false })) return;
    start();
  };
  useKey("Enter", startFromEnter, {}, [startFromEnter]);
}
