import type { StudyRating } from "@/entities/study-answer";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { ModalDialog } from "@/shared/ui/modal-dialog";

type StudyHelpDialogControl =
  | "cardSwipeUp"
  | "cardSwipeDown"
  | "cardSwipeLeft"
  | "cardSwipeRight"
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

type StudyHelpDialogAction =
  | "viewModeHidden"
  | "enterViewMode"
  | "exitViewMode"
  | "viewModeScroll"
  | "viewModeAutoPlay"
  | "previousCard"
  | "DoNothing"
  | "GoBack"
  | "GoToNextCard"
  | `Rate${Capitalize<StudyRating>}`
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

interface StudyHelpDialogRow {
  control: StudyHelpDialogControl;
  action: StudyHelpDialogAction;
}

const controlKeys = {
  viewMode: "studySession.help.controls.viewMode",
  cardSwipeUp: "studySession.help.controls.cardSwipeUp",
  cardSwipeDown: "studySession.help.controls.cardSwipeDown",
  cardSwipeLeft: "studySession.help.controls.cardSwipeLeft",
  cardSwipeRight: "studySession.help.controls.cardSwipeRight",
  longFront: "studySession.help.controls.longFront",
  flip: "studySession.help.controls.flip",
  ratingKeys: "studySession.help.controls.ratingKeys",
  autoPlay: "studySession.help.controls.autoPlay",
  swipeButtons: "studySession.help.controls.swipeButtons",
  playbackControls: "studySession.help.controls.playbackControls",
  skipControls: "studySession.help.controls.skipControls",
  cardDetails: "studySession.help.controls.cardDetails",
  exit: "studySession.help.controls.exit",
} as const satisfies Record<StudyHelpDialogControl, string>;

const actionKeys = {
  viewModeHidden: "studySession.help.actions.viewModeHidden",
  enterViewMode: "studySession.help.actions.enterViewMode",
  exitViewMode: "studySession.help.actions.exitViewMode",
  viewModeScroll: "studySession.help.actions.viewModeScroll",
  viewModeAutoPlay: "studySession.help.actions.viewModeAutoPlay",
  previousCard: "deckView.helpPrevious",
  DoNothing: "studySession.help.actions.DoNothing",
  GoBack: "studySession.help.actions.GoBack",
  GoToNextCard: "studySession.help.actions.GoToNextCard",
  RateGood: "studySession.help.actions.RateGood",
  RateAgain: "studySession.help.actions.RateAgain",
  RateHard: "studySession.help.actions.RateHard",
  RateEasy: "studySession.help.actions.RateEasy",
  longFront: "studySession.help.actions.longFront",
  flip: "studySession.help.actions.flip",
  ratingKeys: "studySession.help.actions.ratingKeys",
  autoPlay: "studySession.help.actions.autoPlay",
  autoPlayUnavailable: "studySession.help.actions.autoPlayUnavailable",
  swipeButtonsVisible: "studySession.help.actions.swipeButtonsVisible",
  swipeButtonsHidden: "studySession.help.actions.swipeButtonsHidden",
  playbackControlsVisible: "studySession.help.actions.playbackControlsVisible",
  playbackControlsHidden: "studySession.help.actions.playbackControlsHidden",
  playbackControlsUnavailable: "studySession.help.actions.playbackControlsUnavailable",
  skipControlsVisible: "studySession.help.actions.skipControlsVisible",
  skipControlsHidden: "studySession.help.actions.skipControlsHidden",
  cardDetails: "studySession.help.actions.cardDetails",
  exit: "studySession.help.actions.exit",
  returnToDeckList: "deckView.helpExit",
  exitHidden: "studySession.help.actions.exitHidden",
} as const satisfies Record<StudyHelpDialogAction, string>;

export interface StudyHelpDialogProps {
  rows: readonly StudyHelpDialogRow[];
  title?: string;
  description?: string;
  restoreTriggerFocus: () => void;
  onClose: () => void;
}

export const StudyHelpDialog: React.FC<StudyHelpDialogProps> = (props) => {
  const { t } = useTranslation();
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const descriptionId = React.useId();

  return (
    <ModalDialog
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      initialFocusRef={closeRef}
      restoreFocus={props.restoreTriggerFocus}
      onCancel={props.onClose}
      className="max-h-[calc(100%_-_3rem)] w-[calc(100%_-_2*var(--spacing-shell-gutter))] max-w-reading overflow-y-auto rounded-surface border border-border bg-surface-elevated p-4 text-ink shadow-elevated backdrop:bg-canvas/75 backdrop:backdrop-blur-sm sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-title font-bold">
            {props.title ?? t("studySession.help.title")}
          </h2>
          <p id={descriptionId} className="mt-2 text-body text-ink-muted">
            {props.description ?? t("studySession.help.description")}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-control border border-border px-3 py-2 font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          onClick={props.onClose}
        >
          {t("studySession.help.close")}
        </button>
      </div>
      <dl className="mt-6 divide-y divide-border border-y border-border">
        {props.rows.map((row) => (
          <div key={row.control} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
            <dt className="font-bold text-ink">{t(controlKeys[row.control])}</dt>
            <dd className="text-body text-ink-muted">{t(actionKeys[row.action])}</dd>
          </div>
        ))}
      </dl>
    </ModalDialog>
  );
};
