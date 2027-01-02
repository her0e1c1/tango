import type { Preferences, SwipeDirection } from "@/entities/preference";

type SwipeAction = Preferences["controls"][SwipeDirection];

type StudyHelpControlId =
  | SwipeDirection
  | "longFront"
  | "viewMode"
  | "flip"
  | "ratingKeys"
  | "autoPlay"
  | "swipeButtons"
  | "playbackControls"
  | "skipControls"
  | "cardDetails"
  | "exit";

type StudyHelpActionId =
  | "viewModeHidden"
  | "enterViewMode"
  | "exitViewMode"
  | "viewModeScroll"
  | "viewModeAutoPlay"
  | SwipeAction
  | "previousCard"
  | "longFront"
  | "flip"
  | "ratingKeys"
  | "autoPlay"
  | "autoPlayUnavailable"
  | "swipeButtonsVisible"
  | "swipeButtonsHidden"
  | "playbackControlsVisible"
  | "playbackControlsHidden"
  | "playbackControlsUnavailable"
  | "skipControlsVisible"
  | "skipControlsHidden"
  | "cardDetails"
  | "exit"
  | "returnToDeckList"
  | "exitHidden";

interface StudyHelpRow {
  control: StudyHelpControlId;
  action: StudyHelpActionId;
}

type HelpActionOverrides = Partial<Record<SwipeDirection, SwipeAction | "previousCard">> & {
  exit?: "exit" | "returnToDeckList";
};

const directionOrder: readonly SwipeDirection[] = ["cardSwipeUp", "cardSwipeDown", "cardSwipeLeft", "cardSwipeRight"];

export const buildCardPlayerHelpRows = (
  preferences: Preferences,
  { exit = "exit", ...mappings }: HelpActionOverrides = {},
  includeStudyControls = true
): readonly StudyHelpRow[] => {
  const viewMode = preferences.controls.viewMode;
  const playbackAvailable = preferences.study.cardInterval > 0;
  const rows: StudyHelpRow[] = directionOrder.map((direction) => ({
    control: direction,
    action: viewMode ? "viewModeScroll" : (mappings[direction] ?? preferences.controls[direction]),
  }));

  rows.push(
    {
      control: "viewMode",
      action: !preferences.controls.showViewMode ? "viewModeHidden" : viewMode ? "exitViewMode" : "enterViewMode",
    },
    { control: "flip", action: viewMode ? "exitViewMode" : "flip" },
    {
      control: "autoPlay",
      action: playbackAvailable ? (viewMode ? "viewModeAutoPlay" : "autoPlay") : "autoPlayUnavailable",
    },
    {
      control: "swipeButtons",
      action: preferences.controls.showSwipeButtonList ? "swipeButtonsVisible" : "swipeButtonsHidden",
    },
    {
      control: "playbackControls",
      action: playbackAvailable
        ? preferences.controls.showPlaybackControls
          ? "playbackControlsVisible"
          : "playbackControlsHidden"
        : "playbackControlsUnavailable",
    }
  );
  if (includeStudyControls) {
    rows.push(
      { control: "longFront", action: "longFront" },
      { control: "ratingKeys", action: "ratingKeys" },
      {
        control: "skipControls",
        action: preferences.controls.showSkip ? "skipControlsVisible" : "skipControlsHidden",
      }
    );
  }
  rows.push(
    { control: "cardDetails", action: "cardDetails" },
    { control: "exit", action: preferences.controls.showBack ? exit : "exitHidden" }
  );

  return rows;
};
