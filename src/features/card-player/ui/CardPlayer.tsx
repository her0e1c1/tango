import cx from "classnames";
import type { TFunction } from "i18next";
import * as React from "react";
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
import { useSwipeable } from "react-swipeable";
import { Overlay } from "@/shared/ui/feedback";

import { Controller, type ControllerProps } from "./Controller";
import { StudyHelpDialog, type StudyHelpDialogProps } from "./StudyHelpDialog";
import { SwipeButtonList, type SwipeButtonListProps } from "./SwipeButtonList";

type StudyLayoutStyles = React.CSSProperties & {
  "--study-safe-area-top": string;
  "--study-safe-area-bottom": string;
  "--study-toolbar-top": string;
  "--study-card-top": string;
  "--study-front-top": string;
};

const studyLayoutStyles: StudyLayoutStyles = {
  "--study-safe-area-top": "env(safe-area-inset-top)",
  "--study-safe-area-bottom": "env(safe-area-inset-bottom)",
  "--study-toolbar-top": "calc(0.75rem + var(--study-safe-area-top))",
  "--study-card-top": "calc(var(--study-toolbar-top) + var(--spacing-touch) + 0.75rem)",
  "--study-front-top": "calc(var(--study-card-top) + var(--spacing-touch))",
};

const exposeControlsHeight = (controls: HTMLDivElement) => {
  const player = controls.parentElement;
  if (player === null) return;
  const observer = new ResizeObserver(() =>
    player.style.setProperty("--study-controls-height", `${String(controls.offsetHeight)}px`)
  );
  observer.observe(controls, { box: "border-box" });
  return () => {
    observer.disconnect();
    player.style.removeProperty("--study-controls-height");
  };
};

// The marker reserves Space for answer scrolling, while the named region makes the focus target discoverable.
const answerSurfaceProps = {
  role: "region",
  "data-study-answer-scroll": "",
  tabIndex: 0,
} as const;

export interface CardPlayerProps {
  editLink?: {
    visible: boolean;
    onToggle: () => void;
    element: React.ReactNode;
  };
  showBackText?: boolean;
  allowBackHorizontalSwipe?: boolean;
  answerLabel?: string;
  cardKey?: string;
  showViewMode: boolean;
  onToggleShowViewMode: () => void;
  showHelp: boolean;
  viewMode: boolean;
  onToggleViewMode: () => void;
  showCardDetails: boolean;
  showSwipeControls: boolean;
  showPlaybackControls: boolean;
  showSkipControls?: boolean;
  playbackControlsAvailable: boolean;
  backTextSlot?: React.ReactNode;
  cardOverlaySlot?: React.ReactNode;
  frontTextSlot?: React.ReactNode;
  actionSlot?: React.ReactNode;
  backTextOverlay?: {
    onClickLeft?: () => void;
    onClickRight?: () => void;
  };
  controller?: ControllerProps;
  swipeButtonList?: SwipeButtonListProps;
  help: Omit<StudyHelpDialogProps, "onClose" | "restoreTriggerFocus"> & {
    open: boolean;
    triggerLabel?: string;
    onOpen: () => void;
    onClose: () => void;
  };
  onSwipeLeft?: () => void;
  onSwipeUp?: () => void;
  onSwipeRight?: () => void;
  onSwipeDown?: () => void;
  onBack: () => void;
  showBackButton?: boolean;
  onToggleShowBackButton?: () => void;
  onFrontClick?: () => void;
  onAnswerClick?: () => void;
  onToggleCardDetails: () => void;
  onToggleHelp: () => void;
  onToggleSwipeControls: () => void;
  onTogglePlaybackControls: () => void;
  onToggleSkipControls?: () => void;
}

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
  showBackButton: boolean | undefined;
  onToggleShowBackButton: (() => void) | undefined;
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

const getStudyModeActionTitles = (
  t: TFunction,
  state: Pick<
    StudyModeActionsProps,
    "showCardDetails" | "showSwipeControls" | "showPlaybackControls" | "playbackControlsAvailable"
  > & { showSkipControls: boolean }
) => ({
  swipe: state.showSwipeControls
    ? t("studySession.toolbar.swipeControls.hide")
    : t("studySession.toolbar.swipeControls.show"),
  playback: !state.playbackControlsAvailable
    ? t("studySession.toolbar.playbackUnavailable")
    : t(
        state.showPlaybackControls
          ? "studySession.toolbar.playbackControls.hide"
          : "studySession.toolbar.playbackControls.show"
      ),
  cardDetails: state.showCardDetails
    ? t("studySession.toolbar.cardDetails.hide")
    : t("studySession.toolbar.cardDetails.show"),
  skip: state.showSkipControls
    ? t("studySession.toolbar.skipControls.hide")
    : t("studySession.toolbar.skipControls.show"),
});

const StudyModeActions: React.FC<StudyModeActionsProps> = (props) => {
  const { t } = useTranslation();
  const showSkipControls = props.showSkipControls ?? false;
  const titles = getStudyModeActionTitles(t, { ...props, showSkipControls });

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {props.onToggleShowBackButton !== undefined ? (
        <button
          type="button"
          aria-label={t("studySession.toolbar.backButton.label")}
          aria-pressed={props.showBackButton !== false}
          title={t(
            props.showBackButton === false
              ? "studySession.toolbar.backButton.show"
              : "studySession.toolbar.backButton.hide"
          )}
          className={toolbarButtonClass}
          onClick={props.onToggleShowBackButton}
          onKeyDown={props.onEscape}
        >
          <AiOutlineLeft aria-hidden="true" className="text-xl" />
        </button>
      ) : null}
      <button
        type="button"
        aria-label={t("studySession.toolbar.swipeControls.label")}
        aria-pressed={props.showSwipeControls}
        title={titles.swipe}
        className={toolbarButtonClass}
        onClick={props.onToggleSwipeControls}
        onKeyDown={props.onEscape}
      >
        <MdSwipe aria-hidden="true" className="text-xl" />
      </button>
      <button
        type="button"
        aria-label={t("studySession.toolbar.playbackControls.label")}
        aria-pressed={props.showPlaybackControls}
        aria-disabled={!props.playbackControlsAvailable}
        aria-describedby={!props.playbackControlsAvailable ? props.playbackDescriptionId : undefined}
        title={titles.playback}
        className={cx(toolbarButtonClass, !props.playbackControlsAvailable && "cursor-not-allowed opacity-50")}
        onClick={props.playbackControlsAvailable ? props.onTogglePlaybackControls : undefined}
        onKeyDown={props.onEscape}
      >
        <AiOutlinePlayCircle aria-hidden="true" className="text-xl" />
      </button>
      {props.onToggleSkipControls !== undefined ? (
        <button
          type="button"
          aria-label={t("studySession.toolbar.skipControls.label")}
          aria-pressed={showSkipControls}
          title={titles.skip}
          className={toolbarButtonClass}
          onClick={props.onToggleSkipControls}
          onKeyDown={props.onEscape}
        >
          <AiOutlineForward aria-hidden="true" className="text-xl" />
        </button>
      ) : null}
      <button
        type="button"
        aria-label={t("studySession.toolbar.cardDetails.label")}
        aria-pressed={props.showCardDetails}
        title={titles.cardDetails}
        className={toolbarButtonClass}
        onClick={props.onToggleCardDetails}
        onKeyDown={props.onEscape}
      >
        {props.showCardDetails ? (
          <AiOutlineEye aria-hidden="true" className="text-xl" />
        ) : (
          <AiOutlineEyeInvisible aria-hidden="true" className="text-xl" />
        )}
      </button>
    </div>
  );
};

interface StudyToolbarProps {
  editLink?: {
    visible: boolean;
    onToggle: () => void;
    element: React.ReactNode;
  };
  ref?: React.RefObject<HTMLButtonElement | null>;
  helpTriggerLabel?: string;
  open: boolean;
  showViewMode: boolean;
  onToggleShowViewMode: () => void;
  showHelp: boolean;
  viewMode: boolean;
  onToggleViewMode: () => void;
  showCardDetails: boolean;
  showSwipeControls: boolean;
  showPlaybackControls: boolean;
  showSkipControls?: boolean;
  playbackControlsAvailable: boolean;
  onOpenHelp: () => void;
  onToggleHelp: () => void;
  onToggleOpen: () => void;
  onToggleCardDetails: () => void;
  onBack: () => void;
  showBackButton?: boolean;
  onToggleShowBackButton?: () => void;
  onToggleSwipeControls: () => void;
  onTogglePlaybackControls: () => void;
  onToggleSkipControls?: () => void;
}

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

const ToolbarBack = ({
  visible,
  onBack,
  onEscape,
}: {
  visible: boolean;
  onBack: () => void;
  onEscape: React.KeyboardEventHandler<HTMLButtonElement>;
}) => {
  const { t } = useTranslation();
  if (!visible) return null;
  return (
    <button
      type="button"
      aria-label={t("studySession.toolbar.back")}
      className={cx(
        toolbarButtonClass,
        "absolute left-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-left))] top-0"
      )}
      onClick={onBack}
      onKeyDown={onEscape}
    >
      <AiOutlineLeft aria-hidden="true" className="text-xl" />
    </button>
  );
};

const StudyToolbar: React.FC<StudyToolbarProps> = ({ ref: helpTriggerRef, ...props }) => {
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
      <ToolbarBack visible={props.showBackButton !== false} onBack={props.onBack} onEscape={closeOnEscape} />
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
            props.viewMode
              ? "px-shell-gutter pt-[calc(var(--spacing-touch)+0.25rem)]"
              : props.editLink === undefined
                ? "pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right)+var(--spacing-touch)*3+0.75rem)] max-[479px]:absolute max-[479px]:inset-x-0 max-[479px]:top-[calc(var(--spacing-touch)+0.25rem)] max-[479px]:pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))]"
                : "pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right)+var(--spacing-touch)*4+1rem)] max-[499px]:absolute max-[499px]:inset-x-0 max-[499px]:top-[calc(var(--spacing-touch)+0.25rem)] max-[499px]:pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))]"
          )}
        >
          <StudyModeActions
            showBackButton={props.showBackButton}
            onToggleShowBackButton={props.onToggleShowBackButton}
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

const scrollAnswerFromOverlay = (event: WheelEvent) => {
  const answerSurface = (event.currentTarget as HTMLElement).closest<HTMLDivElement>("[data-study-answer-scroll]");
  if (answerSurface === null || event.deltaY === 0) return;

  // React delegates wheel events passively, so this native listener must remain cancelable to avoid a second native scroll.
  const multiplier =
    event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? answerSurface.clientHeight
        : 1;
  answerSurface.scrollTop += event.deltaY * multiplier;
  event.preventDefault();
  event.stopPropagation();
};

const BackTextEdgeOverlay: React.FC<{
  ariaLabel: string;
  className: string;
  onClick: () => void;
}> = ({ ariaLabel, className, onClick }) => {
  const wheelTargetRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const wheelTarget = wheelTargetRef.current;
    if (wheelTarget === null) return;

    wheelTarget.addEventListener("wheel", scrollAnswerFromOverlay, { passive: false });
    return () => wheelTarget.removeEventListener("wheel", scrollAnswerFromOverlay);
  }, []);

  return (
    <div ref={wheelTargetRef} className={cx("pointer-events-auto absolute inset-y-0 touch-pan-y", className)}>
      <Overlay
        className="pointer-events-auto inset-0 size-full touch-pan-y"
        position="center"
        variant="transparent"
        ariaLabel={ariaLabel}
        onClick={onClick}
      />
    </div>
  );
};

const BackTextOverlays: React.FC<{
  overlay: CardPlayerProps["backTextOverlay"];
}> = ({ overlay }) => {
  const { t } = useTranslation();
  if (overlay?.onClickLeft === undefined && overlay?.onClickRight === undefined) return null;

  return (
    // The fixed wrapper stays nested under the answer so scroll drags still suppress their trailing click.
    <div className="pointer-events-none fixed inset-0 z-30">
      {/* Edge taps stay explicit actions, while vertical touch pans remain native answer scrolling gestures. */}
      {overlay.onClickLeft !== undefined ? (
        <BackTextEdgeOverlay
          className="left-0 w-20"
          ariaLabel={t("studySession.swipeActions.left")}
          onClick={overlay.onClickLeft}
        />
      ) : null}
      {overlay.onClickRight !== undefined ? (
        <BackTextEdgeOverlay
          // Leave a pointer-free scrollbar gutter while the hit area floats over the answer.
          className="right-5 w-[calc(5rem-1.25rem)]"
          ariaLabel={t("studySession.swipeActions.right")}
          onClick={overlay.onClickRight}
        />
      ) : null}
    </div>
  );
};

const CardContent: React.FC<{
  showBackText: boolean | undefined;
  viewMode: boolean;
  hideCardOverlayOnNarrowScreen: boolean;
  hasEditLink: boolean;
  backTextSlot: React.ReactNode | undefined;
  frontTextSlot: React.ReactNode | undefined;
  cardOverlaySlot: React.ReactNode | undefined;
  backTextOverlay: CardPlayerProps["backTextOverlay"];
}> = ({
  showBackText,
  viewMode,
  hideCardOverlayOnNarrowScreen,
  hasEditLink,
  backTextSlot,
  frontTextSlot,
  cardOverlaySlot,
  backTextOverlay,
}) => {
  if (showBackText && backTextSlot != null) {
    return (
      <>
        <BackTextOverlays overlay={backTextOverlay} />
        {/* Edge actions float above the full-width answer so enabling them never changes the Card layout. */}
        <div data-study-answer-content="" className="flex min-h-full w-full">
          {backTextSlot}
        </div>
      </>
    );
  }
  if (viewMode) return <div data-study-front-content="">{frontTextSlot}</div>;
  if (frontTextSlot != null) {
    return (
      <div className="relative flex min-h-full flex-col">
        {cardOverlaySlot != null ? (
          <div
            data-study-card-overlay=""
            className={cx(
              "absolute inset-x-0 top-[var(--study-card-top)] h-touch",
              hideCardOverlayOnNarrowScreen && (hasEditLink ? "max-[499px]:hidden" : "max-[479px]:hidden")
            )}
          >
            {cardOverlaySlot}
          </div>
        ) : null}
        {/* Equal growth from reversed safe-area bases centers a short front optically on asymmetric iPhone
            insets; the min-heights keep a long front clear of the toolbar, card details, and controls. */}
        <div className="min-h-[var(--study-front-top)] flex-[1_1_var(--study-safe-area-bottom)]" />
        {frontTextSlot}
        <div className="min-h-[var(--study-controls-height,0px)] flex-[1_1_var(--study-safe-area-top)]" />
      </div>
    );
  }
  return null;
};

const Controls: React.FC<{
  ref: React.RefCallback<HTMLDivElement>;
  viewMode: boolean;
  showBackText: boolean | undefined;
  showSwipeControls: boolean;
  showPlaybackControls: boolean;
  playbackControlsAvailable: boolean;
  swipeButtonList: SwipeButtonListProps | undefined;
  controller: ControllerProps | undefined;
  actionSlot: React.ReactNode;
}> = ({
  ref,
  viewMode,
  showBackText,
  showSwipeControls,
  showPlaybackControls,
  playbackControlsAvailable,
  swipeButtonList,
  controller,
  actionSlot,
}) => {
  const showController = showPlaybackControls && playbackControlsAvailable;
  if (!(showSwipeControls || showController || actionSlot)) return null;
  return (
    // Normal prompts stay centered, and taps beside the floating dock reach the card. Reading surfaces reserve
    // space instead, so the dock cannot cover the text or pass taps to the answer's edge overlays.
    <div
      ref={ref}
      className={cx(
        "z-40 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pl-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-left))] pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))] pt-2 short-screen:pb-[calc(0.5rem+env(safe-area-inset-bottom))] short-screen:pt-1",
        viewMode || showBackText ? "relative shrink-0" : "pointer-events-none absolute inset-x-0 bottom-0"
      )}
    >
      {/* Short screens put every control in one row, so a one-line front fits without scrolling and
          vertical swipes still rate it. */}
      <div className="pointer-events-auto mx-auto w-full max-w-content space-y-2 rounded-surface border border-border bg-surface-elevated/90 p-2 shadow-elevated backdrop-blur-md short-screen:flex short-screen:items-center short-screen:justify-center short-screen:gap-2 short-screen:py-1 short-screen:*:m-0">
        {showSwipeControls ? <SwipeButtonList {...swipeButtonList} /> : null}
        {showController ? <Controller {...controller} /> : null}
        {actionSlot ? <div className="short-screen:flex-none">{actionSlot}</div> : null}
      </div>
    </div>
  );
};

function getReadingSurface(
  viewMode: boolean,
  showBackText: boolean | undefined,
  answerLabel: string,
  frontLabel: string,
  toolbar: { actionsOpen: boolean; hasEditLink: boolean }
) {
  if (showBackText)
    return {
      ...answerSurfaceProps,
      "aria-label": answerLabel,
      className: "relative min-h-0 flex-1 overflow-y-auto pt-[env(safe-area-inset-top)]",
    };
  if (viewMode)
    return {
      role: "region",
      tabIndex: 0,
      "data-study-front-scroll": "",
      "aria-label": frontLabel,
      className:
        "relative min-h-0 flex-1 overflow-y-auto [touch-action:pan-y_pinch-zoom] overscroll-contain short-screen:min-h-[50svh] short-screen:flex-none short-screen:h-[50svh]",
    };
  return {
    // Scroll padding keeps PageDown from moving lines under the toolbar or the controls. The toolbar has no
    // background, so the mask fades scrolled lines out before they reach its icons, across the gap under the
    // toolbar and the bottom quarter of the icon row.
    className: cx(
      "relative min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-pb-[var(--study-controls-height,0px)] scroll-pt-[var(--study-front-top)] [--study-chrome-bottom:var(--study-card-top)] [mask-image:linear-gradient(to_bottom,transparent_calc(var(--study-chrome-bottom)-0.75rem-var(--spacing-touch)*0.25),black_var(--study-chrome-bottom))]",
      // Open actions wrap into a second row at the toolbar's own widths, so the fade moves below that row.
      toolbar.actionsOpen &&
        (toolbar.hasEditLink
          ? "max-[499px]:[--study-chrome-bottom:calc(var(--study-card-top)+var(--spacing-touch)+0.25rem)]"
          : "max-[479px]:[--study-chrome-bottom:calc(var(--study-card-top)+var(--spacing-touch)+0.25rem)]")
    ),
  };
}

function clickCardSurface(
  event: React.MouseEvent<HTMLDivElement>,
  viewMode: boolean,
  props: Pick<CardPlayerProps, "showBackText" | "onFrontClick" | "onAnswerClick" | "onToggleViewMode">
): void {
  if (event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest("a, button, [role='button'], input, select, textarea"))
    return;
  if (!viewMode) {
    if (props.showBackText) props.onAnswerClick?.();
    else props.onFrontClick?.();
    return;
  }
  const selection = window.getSelection();
  const selectingFront = selection !== null && !selection.isCollapsed;
  if (selectingFront && selection.anchorNode !== null && event.currentTarget.contains(selection.anchorNode)) return;
  if (event.target instanceof Element && event.target.closest("[data-study-front-content]")) props.onToggleViewMode();
}

const useCardSurfaceGestures = (
  surfaceRef: React.RefObject<HTMLDivElement | null>,
  viewMode: boolean,
  props: Pick<
    CardPlayerProps,
    | "showBackText"
    | "allowBackHorizontalSwipe"
    | "onSwipeLeft"
    | "onSwipeRight"
    | "onSwipeUp"
    | "onSwipeDown"
    | "onFrontClick"
    | "onAnswerClick"
    | "onToggleViewMode"
  >
) => {
  const suppressCardClick = React.useRef(false);
  const suppressCardClickTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(
    () => () => {
      if (suppressCardClickTimer.current !== undefined) clearTimeout(suppressCardClickTimer.current);
    },
    []
  );

  const suppressTrailingCardClick = () => {
    // Browsers emit a click after a mouse drag; keep that click from also flipping the study card.
    suppressCardClick.current = true;
    if (suppressCardClickTimer.current !== undefined) clearTimeout(suppressCardClickTimer.current);
    suppressCardClickTimer.current = setTimeout(() => {
      suppressCardClick.current = false;
      suppressCardClickTimer.current = undefined;
    }, 0);
  };

  const allowVerticalSwipe = !viewMode && !props.showBackText;
  const whenPromptFits = (action: (() => void) | undefined) => () => {
    const surface = surfaceRef.current;
    if (surface === null || surface.scrollHeight <= surface.clientHeight) action?.();
  };
  const allowHorizontalSwipe = !viewMode && (!props.showBackText || props.allowBackHorizontalSwipe);
  const swipeHandlers = useSwipeable({
    onSwiped: suppressTrailingCardClick,
    ...(allowHorizontalSwipe ? { onSwipedLeft: props.onSwipeLeft, onSwipedRight: props.onSwipeRight } : {}),
    ...(allowVerticalSwipe
      ? { onSwipedUp: whenPromptFits(props.onSwipeUp), onSwipedDown: whenPromptFits(props.onSwipeDown) }
      : {}),
    trackMouse: true,
  });

  const startPrimaryMouseSwipe: React.MouseEventHandler<HTMLDivElement> = (event) => {
    // react-swipeable tracks every mouse button by default, but only the primary button may change study progress.
    if (event.button === 0) swipeHandlers.onMouseDown?.(event);
  };

  const stopTrailingCardClick: React.MouseEventHandler<HTMLDivElement> = (event) => {
    if (!suppressCardClick.current) return;

    suppressCardClick.current = false;
    if (suppressCardClickTimer.current !== undefined) clearTimeout(suppressCardClickTimer.current);
    suppressCardClickTimer.current = undefined;
    event.preventDefault();
    event.stopPropagation();
  };

  return {
    ...swipeHandlers,
    onClickCapture: stopTrailingCardClick,
    onClick: (event: React.MouseEvent<HTMLDivElement>) => clickCardSurface(event, viewMode, props),
    onMouseDown: startPrimaryMouseSwipe,
  };
};

export const CardPlayer: React.FC<CardPlayerProps> = (props) => {
  const { t } = useTranslation();
  const viewMode = props.viewMode && !props.showBackText;
  const [studyActionsOpen, setStudyActionsOpen] = React.useState(false);
  const readingSurface = getReadingSurface(
    viewMode,
    props.showBackText,
    props.answerLabel ?? t("studySession.answerAria"),
    t("studySession.frontAria"),
    { actionsOpen: studyActionsOpen, hasEditLink: props.editLink !== undefined }
  );
  // Safari does not focus pointer-activated buttons by default, so Help must restore this explicit trigger.
  const helpTriggerRef = React.useRef<HTMLButtonElement>(null);
  const restoreHelpTriggerFocus = () => {
    if (helpTriggerRef.current?.isConnected) helpTriggerRef.current.focus();
  };
  const surfaceRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (surfaceRef.current !== null) surfaceRef.current.scrollTop = 0;
  }, [props.cardKey, props.showBackText, viewMode]);
  React.useEffect(() => {
    if (viewMode) surfaceRef.current?.focus({ preventScroll: true });
  }, [viewMode]);
  const cardGestureHandlers = useCardSurfaceGestures(surfaceRef, viewMode, props);

  return (
    <div
      className={cx(
        "relative flex h-full min-h-0 flex-1 flex-col bg-canvas text-ink",
        viewMode && "short-screen:overflow-y-auto"
      )}
      style={studyLayoutStyles}
    >
      {!props.showBackText ? (
        <StudyToolbar
          {...props}
          ref={helpTriggerRef}
          {...(props.help.triggerLabel !== undefined ? { helpTriggerLabel: props.help.triggerLabel } : {})}
          viewMode={viewMode}
          onToggleViewMode={props.onToggleViewMode}
          open={studyActionsOpen}
          showViewMode={props.showViewMode}
          onToggleShowViewMode={props.onToggleShowViewMode}
          showHelp={props.showHelp}
          showCardDetails={props.showCardDetails}
          showSwipeControls={props.showSwipeControls}
          showPlaybackControls={props.showPlaybackControls}
          playbackControlsAvailable={props.playbackControlsAvailable}
          onOpenHelp={props.help.onOpen}
          onToggleHelp={props.onToggleHelp}
          onToggleOpen={() => setStudyActionsOpen((open) => !open)}
          onToggleCardDetails={props.onToggleCardDetails}
          onBack={props.onBack}
          onToggleSwipeControls={props.onToggleSwipeControls}
          onTogglePlaybackControls={props.onTogglePlaybackControls}
        />
      ) : null}
      {viewMode && props.showCardDetails && props.cardOverlaySlot != null ? (
        <div data-study-card-overlay="" className="relative h-touch shrink-0">
          {props.cardOverlaySlot}
        </div>
      ) : null}
      <div
        {...readingSurface}
        {...cardGestureHandlers}
        ref={(element) => {
          surfaceRef.current = element;
          cardGestureHandlers.ref(element);
        }}
      >
        <CardContent
          viewMode={viewMode}
          showBackText={props.showBackText}
          hideCardOverlayOnNarrowScreen={studyActionsOpen}
          hasEditLink={props.editLink !== undefined}
          backTextSlot={props.backTextSlot}
          frontTextSlot={props.frontTextSlot}
          cardOverlaySlot={props.showCardDetails ? props.cardOverlaySlot : undefined}
          backTextOverlay={props.backTextOverlay}
        />
      </div>
      <Controls
        ref={exposeControlsHeight}
        viewMode={viewMode}
        showBackText={props.showBackText}
        showSwipeControls={props.showSwipeControls}
        showPlaybackControls={props.showPlaybackControls}
        playbackControlsAvailable={props.playbackControlsAvailable}
        swipeButtonList={props.swipeButtonList}
        controller={props.controller}
        actionSlot={props.actionSlot}
      />
      {props.help.open ? (
        <StudyHelpDialog {...props.help} restoreTriggerFocus={restoreHelpTriggerFocus} onClose={props.help.onClose} />
      ) : null}
    </div>
  );
};
