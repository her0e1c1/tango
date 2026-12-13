import cx from "classnames";
import type { TFunction } from "i18next";
import * as React from "react";
import type { IconType } from "react-icons";
import {
  AiOutlineRead,
  AiOutlineClose,
  AiOutlineEllipsis,
  AiOutlineEdit,
  AiOutlineEye,
  AiOutlineEyeInvisible,
  AiOutlineForward,
  AiOutlineLeft,
  AiOutlinePlayCircle,
  AiOutlineQuestionCircle,
} from "react-icons/ai";
import { MdSwipe } from "react-icons/md";
import { useTranslation } from "react-i18next";

import type { CardPlayerProps } from "./CardPlayer";

const toolbarButtonClass = cx(
  "pointer-events-auto inline-flex size-touch shrink-0 items-center justify-center rounded-full transition-colors duration-fast ease-calm",
  // aria-pressed alone decides the look, so the muted and hover colors never compete with the pressed ones.
  "not-aria-pressed:text-ink-muted not-aria-pressed:hover:bg-surface-muted not-aria-pressed:hover:text-ink",
  // The hover fades only the fill, so the unavailable playback button keeps its own opacity.
  "aria-pressed:bg-accent-primary aria-pressed:text-ink-inverse aria-pressed:hover:bg-accent-primary/90",
  // The focus ring sits off the button so it stays visible around the solid pressed fill.
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
);

interface StudyModeActionsProps {
  showCardDetails: boolean;
  showSwipeControls: boolean;
  showPlaybackControls: boolean;
  showSkipControls?: boolean;
  playbackControlsAvailable: boolean;
  playbackDescriptionId: string;
  onEscape: React.KeyboardEventHandler<HTMLButtonElement>;
  onToggleCardDetails: () => void;
  onToggleSwipeControls: () => void;
  onTogglePlaybackControls: () => void;
  onToggleSkipControls?: () => void;
}

interface StudyModeAction {
  labelKey: string;
  showKey: string;
  hideKey: string;
  pressed: boolean;
  icon: IconType;
  onToggle: () => void;
  unavailable?: boolean;
}

const StudyModeActions: React.FC<StudyModeActionsProps> = (props) => {
  const { t } = useTranslation();
  const actions: StudyModeAction[] = [
    {
      labelKey: "studySession.toolbar.swipeControls.label",
      showKey: "studySession.toolbar.swipeControls.show",
      hideKey: "studySession.toolbar.swipeControls.hide",
      pressed: props.showSwipeControls,
      icon: MdSwipe,
      onToggle: props.onToggleSwipeControls,
    },
    {
      labelKey: "studySession.toolbar.playbackControls.label",
      showKey: "studySession.toolbar.playbackControls.show",
      hideKey: "studySession.toolbar.playbackControls.hide",
      pressed: props.showPlaybackControls,
      icon: AiOutlinePlayCircle,
      onToggle: props.onTogglePlaybackControls,
      unavailable: !props.playbackControlsAvailable,
    },
    ...(props.onToggleSkipControls !== undefined
      ? [
          {
            labelKey: "studySession.toolbar.skipControls.label",
            showKey: "studySession.toolbar.skipControls.show",
            hideKey: "studySession.toolbar.skipControls.hide",
            pressed: props.showSkipControls ?? false,
            icon: AiOutlineForward,
            onToggle: props.onToggleSkipControls,
          },
        ]
      : []),
    {
      labelKey: "studySession.toolbar.cardDetails.label",
      showKey: "studySession.toolbar.cardDetails.show",
      hideKey: "studySession.toolbar.cardDetails.hide",
      pressed: props.showCardDetails,
      icon: props.showCardDetails ? AiOutlineEye : AiOutlineEyeInvisible,
      onToggle: props.onToggleCardDetails,
    },
  ];

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {actions.map(({ labelKey, showKey, hideKey, pressed, icon: Icon, onToggle, unavailable }) => (
        <button
          key={labelKey}
          type="button"
          aria-label={t(labelKey)}
          aria-pressed={pressed}
          aria-disabled={unavailable}
          aria-describedby={unavailable ? props.playbackDescriptionId : undefined}
          title={unavailable ? t("studySession.toolbar.playbackUnavailable") : t(pressed ? hideKey : showKey)}
          className={cx(toolbarButtonClass, unavailable && "cursor-not-allowed opacity-50")}
          onClick={unavailable ? undefined : onToggle}
          onKeyDown={props.onEscape}
        >
          <Icon aria-hidden="true" className="text-xl" />
        </button>
      ))}
    </div>
  );
};

type StudyToolbarProps = Pick<
  CardPlayerProps,
  | "editLink"
  | "showViewMode"
  | "onToggleShowViewMode"
  | "showBack"
  | "onToggleShowBack"
  | "showHelp"
  | "viewMode"
  | "onToggleViewMode"
  | "showCardDetails"
  | "showSwipeControls"
  | "showPlaybackControls"
  | "showSkipControls"
  | "playbackControlsAvailable"
  | "onToggleHelp"
  | "onToggleCardDetails"
  | "onBack"
  | "onToggleSwipeControls"
  | "onTogglePlaybackControls"
  | "onToggleSkipControls"
> & {
  ref?: React.RefObject<HTMLButtonElement | null>;
  helpTriggerLabel?: string;
  open: boolean;
  actionsWrapClassName: string;
  onOpenHelp: () => void;
  onToggleOpen: () => void;
};

const getStudyToolbarCopy = (
  t: TFunction,
  state: Pick<StudyToolbarProps, "open" | "showHelp" | "helpTriggerLabel">
): { actionToggleLabel: string; helpButtonLabel: string; helpTitle: string } => ({
  actionToggleLabel: state.open ? t("studySession.toolbar.actions.close") : t("studySession.toolbar.actions.open"),
  helpButtonLabel: state.open
    ? t("studySession.toolbar.help.label")
    : (state.helpTriggerLabel ?? t("studySession.help.trigger")),
  helpTitle: state.showHelp ? t("studySession.toolbar.help.hide") : t("studySession.toolbar.help.show"),
});

const ToolbarHelp = (
  props: Pick<StudyToolbarProps, "open" | "showHelp" | "helpTriggerLabel" | "onToggleHelp" | "onOpenHelp"> & {
    onEscape: React.KeyboardEventHandler<HTMLButtonElement>;
  } & { helpRef: React.RefObject<HTMLButtonElement | null> | undefined }
) => {
  const { t } = useTranslation();
  const copy = getStudyToolbarCopy(t, props);
  if (!props.open && !props.showHelp) return null;
  return (
    // Help opens the dialog while actions are closed and controls its visibility while they are open.
    <button
      ref={props.open ? undefined : props.helpRef}
      type="button"
      aria-label={copy.helpButtonLabel}
      aria-pressed={props.open ? props.showHelp : undefined}
      title={props.open ? copy.helpTitle : undefined}
      className={toolbarButtonClass}
      onClick={props.open ? props.onToggleHelp : props.onOpenHelp}
      onKeyDown={props.onEscape}
    >
      <AiOutlineQuestionCircle aria-hidden="true" className="text-xl" />
    </button>
  );
};

const ToolbarViewMode = (
  props: Pick<StudyToolbarProps, "open" | "showViewMode" | "viewMode" | "onToggleShowViewMode" | "onToggleViewMode"> & {
    onEscape: React.KeyboardEventHandler<HTMLButtonElement>;
  }
) => {
  const { t } = useTranslation();
  if (!props.open && !props.showViewMode) return null;
  return (
    <button
      type="button"
      aria-label={t("studySession.toolbar.viewMode.label")}
      aria-pressed={props.open ? props.showViewMode : props.viewMode}
      title={t(
        props.open
          ? props.showViewMode
            ? "studySession.toolbar.viewMode.hide"
            : "studySession.toolbar.viewMode.show"
          : props.viewMode
            ? "studySession.toolbar.viewMode.exit"
            : "studySession.toolbar.viewMode.enter"
      )}
      className={toolbarButtonClass}
      onClick={props.open ? props.onToggleShowViewMode : props.onToggleViewMode}
      onKeyDown={props.onEscape}
    >
      <AiOutlineRead aria-hidden="true" className="text-xl" />
    </button>
  );
};

const ToolbarBack = (
  props: Pick<StudyToolbarProps, "open" | "showBack" | "onToggleShowBack" | "onBack"> & {
    onEscape: React.KeyboardEventHandler<HTMLButtonElement>;
  }
) => {
  const { t } = useTranslation();
  if (!props.open && !props.showBack) return null;
  return (
    // Back leaves the session while actions are closed and controls its own visibility while they are open.
    <button
      type="button"
      aria-label={t(props.open ? "studySession.toolbar.backButton.label" : "studySession.toolbar.back")}
      aria-pressed={props.open ? props.showBack : undefined}
      title={
        props.open
          ? t(props.showBack ? "studySession.toolbar.backButton.hide" : "studySession.toolbar.backButton.show")
          : undefined
      }
      className={cx(
        toolbarButtonClass,
        "absolute left-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-left))] top-0"
      )}
      onClick={props.open ? props.onToggleShowBack : props.onBack}
      onKeyDown={props.onEscape}
    >
      <AiOutlineLeft aria-hidden="true" className="text-xl" />
    </button>
  );
};

const ToolbarEditLink = (
  props: Pick<StudyToolbarProps, "open" | "editLink"> & { onEscape: React.KeyboardEventHandler<HTMLButtonElement> }
) => {
  const { t } = useTranslation();
  if (props.editLink === undefined || (!props.open && !props.editLink.visible)) return null;
  return (
    <div className="shrink-0">
      {props.open ? (
        <button
          type="button"
          aria-label={t("studySession.toolbar.editLink.label")}
          aria-pressed={props.editLink.visible}
          title={t(
            props.editLink.visible ? "studySession.toolbar.editLink.hide" : "studySession.toolbar.editLink.show"
          )}
          className={toolbarButtonClass}
          onClick={props.editLink.onToggle}
          onKeyDown={props.onEscape}
        >
          <AiOutlineEdit aria-hidden="true" className="text-xl" />
        </button>
      ) : (
        props.editLink.element
      )}
    </div>
  );
};

export const StudyToolbar: React.FC<StudyToolbarProps> = ({ ref: helpTriggerRef, ...props }) => {
  const { t } = useTranslation();
  const actionsId = React.useId();
  const playbackDescriptionId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const copy = getStudyToolbarCopy(t, props);

  const closeOnEscape: React.KeyboardEventHandler<HTMLButtonElement> = (event) => {
    if (event.key !== "Escape" || !props.open) return;
    event.preventDefault();
    props.onToggleOpen();
    triggerRef.current?.focus();
  };

  return (
    <div
      className={cx(
        "pointer-events-none z-50 min-h-touch",
        props.viewMode
          ? "relative mt-[var(--study-toolbar-top)] mb-3 shrink-0"
          : "absolute inset-x-0 top-[var(--study-toolbar-top)] h-touch"
      )}
    >
      <ToolbarBack
        open={props.open}
        showBack={props.showBack}
        onToggleShowBack={props.onToggleShowBack}
        onBack={props.onBack}
        onEscape={closeOnEscape}
      />
      <div
        data-testid="toolbar-shortcuts"
        className="absolute right-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))] top-0 flex flex-row-reverse items-center gap-1"
      >
        <button
          ref={triggerRef}
          type="button"
          aria-label={copy.actionToggleLabel}
          aria-expanded={props.open}
          aria-controls={actionsId}
          className={toolbarButtonClass}
          onClick={props.onToggleOpen}
          onKeyDown={closeOnEscape}
        >
          {props.open ? (
            <AiOutlineClose aria-hidden="true" className="text-xl" />
          ) : (
            <AiOutlineEllipsis aria-hidden="true" className="text-xl" />
          )}
        </button>
        <ToolbarHelp
          open={props.open}
          showHelp={props.showHelp}
          onToggleHelp={props.onToggleHelp}
          onOpenHelp={props.onOpenHelp}
          helpRef={helpTriggerRef}
          {...(props.helpTriggerLabel !== undefined ? { helpTriggerLabel: props.helpTriggerLabel } : {})}
          onEscape={closeOnEscape}
        />
        <ToolbarViewMode
          open={props.open}
          showViewMode={props.showViewMode}
          viewMode={props.viewMode}
          onToggleShowViewMode={props.onToggleShowViewMode}
          onToggleViewMode={props.onToggleViewMode}
          onEscape={closeOnEscape}
        />
        <ToolbarEditLink
          open={props.open}
          {...(props.editLink !== undefined ? { editLink: props.editLink } : {})}
          onEscape={closeOnEscape}
        />
      </div>
      {props.open ? (
        // Move secondary actions below the shortcuts before they can overlap on narrow screens.
        <fieldset
          id={actionsId}
          aria-label={t("studySession.toolbar.actions.label")}
          className={cx(
            "pointer-events-none m-0 flex min-h-touch min-w-0 items-center justify-end border-0 p-0",
            props.viewMode ? "px-shell-gutter pt-[calc(var(--spacing-touch)+0.25rem)]" : props.actionsWrapClassName
          )}
        >
          <StudyModeActions
            showCardDetails={props.showCardDetails}
            showSwipeControls={props.showSwipeControls}
            showPlaybackControls={props.showPlaybackControls}
            {...(props.showSkipControls !== undefined ? { showSkipControls: props.showSkipControls } : {})}
            playbackControlsAvailable={props.playbackControlsAvailable}
            playbackDescriptionId={playbackDescriptionId}
            onEscape={closeOnEscape}
            onToggleCardDetails={props.onToggleCardDetails}
            onToggleSwipeControls={props.onToggleSwipeControls}
            onTogglePlaybackControls={props.onTogglePlaybackControls}
            {...(props.onToggleSkipControls !== undefined ? { onToggleSkipControls: props.onToggleSkipControls } : {})}
          />
        </fieldset>
      ) : null}
      {!props.playbackControlsAvailable ? (
        <span id={playbackDescriptionId} className="sr-only">
          {t("studySession.toolbar.playbackUnavailable")}
        </span>
      ) : null}
    </div>
  );
};
