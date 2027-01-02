import { useKey, useLatest } from "react-use";
import {
  getPreferences,
  toggleShowSwipeButtonList,
  type SwipeAction,
  type SwipeDirection,
} from "@/entities/preference";
import { scrollLongFront, shouldIgnoreCardShortcut } from "@/features/card-player";
import { toggleBackText } from "./actions/toggleBackText";
import { toggleAutoPlay } from "./actions/toggleAutoPlay";

const swipeKeys: Partial<Record<string, SwipeDirection>> = {
  ArrowUp: "cardSwipeUp",
  ArrowDown: "cardSwipeDown",
  ArrowLeft: "cardSwipeLeft",
  ArrowRight: "cardSwipeRight",
};
const ratingKeys: Partial<Record<string, SwipeAction>> = {
  "1": "RateAgain",
  "2": "RateHard",
  "3": "RateGood",
  "4": "RateEasy",
};
const commandKeys: Partial<Record<string, () => void>> = {
  Enter: toggleBackText,
  b: toggleShowSwipeButtonList,
  " ": toggleAutoPlay,
};

export function useStudyShortcuts({
  onSwipe,
  onRate,
  status,
  helpOpen,
  showBackText,
}: {
  onSwipe: (direction: SwipeDirection) => void;
  onRate: (action: SwipeAction) => void;
  status: "studying" | "preparing" | "invalid";
  helpOpen: boolean;
  showBackText: boolean;
}): void {
  const latest = useLatest({ onSwipe, onRate, status, helpOpen, showBackText });
  const runWhileStudying = (event: KeyboardEvent) => {
    const current = latest.current;
    if (current.status !== "studying") return;
    const reading = !current.showBackText && getPreferences().controls.viewMode;
    if (shouldIgnoreCardShortcut(event, { helpOpen: current.helpOpen, reading })) return;
    const rating = ratingKeys[event.key];
    if (rating !== undefined) {
      // The prompt keeps these keys inert, so a number never rates an answer the learner has not checked.
      if (current.showBackText) current.onRate(rating);
      return;
    }
    const direction = swipeKeys[event.key];
    if (direction === undefined) {
      commandKeys[event.key]?.();
      return;
    }
    // Directional keys are an input gesture, so the answer keeps them inert even though its dock and edge overlays can act.
    if (!current.showBackText && !scrollLongFront(event)) current.onSwipe(direction);
  };

  useKey(
    (event) => [swipeKeys, ratingKeys, commandKeys].some((keys) => Object.hasOwn(keys, event.key)),
    runWhileStudying
  );
}
