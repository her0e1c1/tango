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
    // Native editing and activation keys take precedence, while unrelated Study shortcuts remain
    // available after a user moves focus into the card or floating controls.
    // Study actions are single presses; leave held keys and browser shortcuts to their native targets.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const current = latest.current;
    // A modal Help surface owns every key while open, including keys without native dialog behavior.
    if (current.status !== "studying" || current.helpOpen || shouldIgnoreCardShortcut(event)) return;
    const direction = swipeKeys[event.key];
    const command = commandKeys[event.key];
    const reading = !current.showBackText && getPreferences().controls.viewMode;
    if (reading && (direction !== undefined || command === toggleAutoPlay)) return;
    if (direction === undefined) {
      command?.();
      return;
    }
    // Directional keys are an input gesture, so the answer keeps them inert even though its dock and edge overlays can act.
    if (!current.showBackText) current.onSwipe(direction);
  };

  useKey((event) => Object.hasOwn(swipeKeys, event.key) || Object.hasOwn(commandKeys, event.key), runWhileStudying);
}
