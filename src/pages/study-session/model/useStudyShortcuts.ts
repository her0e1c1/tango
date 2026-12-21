import { useKey, useLatest } from "react-use";
import { getPreferences, toggleShowSwipeButtonList, type SwipeDirection } from "@/entities/preference";
import { shouldIgnoreCardShortcut } from "@/features/card-player";
import { toggleBackText } from "./actions/toggleBackText";
import { toggleAutoPlay } from "./actions/toggleAutoPlay";

const swipeKeys: Partial<Record<string, SwipeDirection>> = {
  ArrowUp: "cardSwipeUp",
  ArrowDown: "cardSwipeDown",
  ArrowLeft: "cardSwipeLeft",
  ArrowRight: "cardSwipeRight",
};
const commandKeys: Partial<Record<string, () => void>> = {
  Enter: toggleBackText,
  b: toggleShowSwipeButtonList,
  " ": toggleAutoPlay,
};

export function useStudyShortcuts({
  onSwipe,
  status,
  helpOpen,
  showBackText,
}: {
  onSwipe: (direction: SwipeDirection) => void;
  status: "studying" | "preparing" | "invalid";
  helpOpen: boolean;
  showBackText: boolean;
}): void {
  const latest = useLatest({ onSwipe, status, helpOpen, showBackText });
  const runWhileStudying = (event: KeyboardEvent) => {
    const current = latest.current;
    if (current.status !== "studying") return;
    const reading = !current.showBackText && getPreferences().controls.viewMode;
    if (shouldIgnoreCardShortcut(event, { helpOpen: current.helpOpen, reading })) return;
    const direction = swipeKeys[event.key];
    if (direction === undefined) {
      commandKeys[event.key]?.();
      return;
    }
    // Directional keys are an input gesture, so the answer keeps them inert even though its dock and edge overlays can act.
    if (!current.showBackText) current.onSwipe(direction);
  };

  useKey((event) => Object.hasOwn(swipeKeys, event.key) || Object.hasOwn(commandKeys, event.key), runWhileStudying);
}
