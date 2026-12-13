import cx from "classnames";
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
import { getOpenActionsWrapClasses } from "./openActionsWrapClasses";

const toolbarButtonClass = cx(
  "pointer-events-auto inline-flex size-touch shrink-0 items-center justify-center rounded-full transition-colors duration-fast ease-calm",
  // aria-pressed alone decides the look, so the muted and hover colors never compete with the pressed ones.
  "not-aria-pressed:text-ink-muted not-aria-pressed:hover:bg-surface-muted not-aria-pressed:hover:text-ink",
  // The hover fades only the fill, so the unavailable playback button keeps its own opacity.
  "aria-pressed:bg-accent-primary aria-pressed:text-ink-inverse aria-pressed:hover:bg-accent-primary/90",
  // The focus ring sits off the button so it stays visible around the solid pressed fill.
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
);

type StudyModeActionsProps = Pick<
  CardPlayerProps,
  | "showCardDetails"
  | "showSwipeControls"
  | "showPlaybackControls"
  | "showSkipControls"
  | "playbackControlsAvailable"
  | "onToggleCardDetails"
  | "onToggleSwipeControls"
  | "onTogglePlaybackControls"
  | "onToggleSkipControls"
> & {
  playbackDescriptionId: string;
  onEscape: React.KeyboardEventHandler<HTMLButtonElement>;
};

interface StudyModeAction {
  labelKey: string;
  showKey: string;
  hideKey: string;
  pressed: boolean;
  icon: IconType;
  onToggle: () => void;
  playbackUnavailable?: boolean;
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
      playbackUnavailable: !props.playbackControlsAvailable,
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
      {actions.map(({ labelKey, showKey, hideKey, pressed, icon: Icon, onToggle, playbackUnavailable }) => (
        <button
          key={labelKey}
          type="button"
          aria-label={t(labelKey)}
          aria-pressed={pressed}
          aria-disabled={playbackUnavailable}
          aria-describedby={playbackUnavailable ? props.playbackDescriptionId : undefined}
          title={playbackUnavailable ? t("studySession.toolbar.playbackUnavailable") : t(pressed ? hideKey : showKey)}
          className={cx(toolbarButtonClass, playbackUnavailable && "cursor-not-allowed opacity-50")}
          onClick={playbackUnavailable ? undefined : onToggle}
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
  help: Pick<CardPlayerProps["help"], "triggerLabel" | "onOpen">;
  helpTriggerRef: React.RefObject<HTMLButtonElement | null>;
  open: boolean;
  onToggleOpen: () => void;
};

const ToolbarHelp = (
  props: Pick<StudyToolbarProps, "open" | "showHelp" | "help" | "helpTriggerRef" | "onToggleHelp"> & {
    onEscape: React.KeyboardEventHandler<HTMLButtonElement>;
  }
) => {
  const { t } = useTranslation();
  if (!props.open && !props.showHelp) return null;
  return (
    // Help opens the dialog while actions are closed and controls its visibility while they are open.
    <button
      ref={props.open ? undefined : props.helpTriggerRef}
      type="button"
      aria-label={
        props.open ? t("studySession.toolbar.help.label") : (props.help.triggerLabel ?? t("studySession.help.trigger"))
      }
      aria-pressed={props.open ? props.showHelp : undefined}
      title={
        props.open ? t(props.showHelp ? "studySession.toolbar.help.hide" : "studySession.toolbar.help.show") : undefined
      }
      className={toolbarButtonClass}
      onClick={props.open ? props.onToggleHelp : props.help.onOpen}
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

export const StudyToolbar: React.FC<StudyToolbarProps> = (props) => {
  const { t } = useTranslation();
  const actionsId = React.useId();
  const playbackDescriptionId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);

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
          aria-label={t(props.open ? "studySession.toolbar.actions.close" : "studySession.toolbar.actions.open")}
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
          help={props.help}
          helpTriggerRef={props.helpTriggerRef}
          onToggleHelp={props.onToggleHelp}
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
            props.viewMode
              ? "px-shell-gutter pt-[calc(var(--spacing-touch)+0.25rem)]"
              : getOpenActionsWrapClasses(props.editLink !== undefined).actions
          )}
        >
          <StudyModeActions {...props} playbackDescriptionId={playbackDescriptionId} onEscape={closeOnEscape} />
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
