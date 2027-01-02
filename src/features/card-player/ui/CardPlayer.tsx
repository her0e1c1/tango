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
import { useSwipeable } from "react-swipeable";
import { Overlay } from "@/shared/ui/feedback";

import { Controller, type ControllerProps } from "./Controller";
import { StudyHelpDialog, type StudyHelpDialogProps } from "./StudyHelpDialog";
import { SwipeButtonList, type SwipeButtonListProps } from "./SwipeButtonList";
// Open actions wrap into a second row where the shortcuts would overlap them, which the edit link shortcut makes wider.
// Each class stays a complete literal so Tailwind's source scan generates it.
const openActionsWrapClasses = {
  withoutEditLink: {
    actions:
      "pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right)+var(--spacing-touch)*3+0.75rem)] max-[419px]:absolute max-[419px]:inset-x-0 max-[419px]:top-[calc(var(--spacing-touch)+0.25rem)] max-[419px]:pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))]",
    cardOverlay: "max-[419px]:hidden",
    readingSurface: "max-[419px]:[--study-chrome-bottom:calc(var(--study-card-top)+var(--spacing-touch)+0.25rem)]",
  },
  withEditLink: {
    actions:
      "pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right)+var(--spacing-touch)*4+1rem)] max-[499px]:absolute max-[499px]:inset-x-0 max-[499px]:top-[calc(var(--spacing-touch)+0.25rem)] max-[499px]:pr-[calc(var(--spacing-shell-gutter)+env(safe-area-inset-right))]",
    cardOverlay: "max-[499px]:hidden",
    readingSurface: "max-[499px]:[--study-chrome-bottom:calc(var(--study-card-top)+var(--spacing-touch)+0.25rem)]",
  },
};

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
  showBack: boolean;
  onToggleShowBack: () => void;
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

const StudyToolbar: React.FC<StudyToolbarProps> = (props) => {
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
        // The touch size grows with the text size, so cap it where five buttons and their gaps would not fit the width.
        "[--calm-spacing-touch:min(2.75rem,calc((100vw_-_2*var(--spacing-shell-gutter)_-_env(safe-area-inset-left)_-_env(safe-area-inset-right)_-_1rem)/5))]",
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
              : openActionsWrapClasses[props.editLink !== undefined ? "withEditLink" : "withoutEditLink"].actions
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
    // Sticky edges stay within the scroll container for native pans. Overlap the answer without taking its space.
    <div className="pointer-events-none sticky top-0 z-30 -mr-[100%] h-[100cqh] w-full shrink-0">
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
  cardOverlayWrapClassName: string | undefined;
  backTextSlot: React.ReactNode | undefined;
  frontTextSlot: React.ReactNode | undefined;
  cardOverlaySlot: React.ReactNode | undefined;
  backTextOverlay: CardPlayerProps["backTextOverlay"];
}> = ({
  showBackText,
  viewMode,
  cardOverlayWrapClassName,
  backTextSlot,
  frontTextSlot,
  cardOverlaySlot,
  backTextOverlay,
}) => {
  if (showBackText && backTextSlot != null) {
    return (
      <div data-study-answer-content="" className="flex min-h-full w-full">
        <BackTextOverlays overlay={backTextOverlay} />
        {backTextSlot}
      </div>
    );
  }
  if (viewMode) return <div data-study-front-content="">{frontTextSlot}</div>;
  if (frontTextSlot != null) {
    return (
      <div className="relative flex min-h-full flex-col">
        {cardOverlaySlot != null ? (
          <div
            data-study-card-overlay=""
            className={cx("absolute inset-x-0 top-[var(--study-card-top)] h-touch", cardOverlayWrapClassName)}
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
  fadeWrapClassName: string | undefined
) {
  if (showBackText)
    return {
      ...answerSurfaceProps,
      "aria-label": answerLabel,
      className: "relative min-h-0 flex-1 overflow-y-auto pt-[env(safe-area-inset-top)] [container-type:size]",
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
      // The fade moves below the second row that open actions wrap into.
      fadeWrapClassName
    ),
  };
}

const hasSelectedText = (surface: Element | null) => {
  const selection = window.getSelection();
  return selection !== null && !selection.isCollapsed && (surface?.contains(selection.anchorNode) ?? false);
};

function clickCardSurface(
  event: React.MouseEvent<HTMLDivElement>,
  viewMode: boolean,
  props: Pick<CardPlayerProps, "showBackText" | "onFrontClick" | "onAnswerClick" | "onToggleViewMode">
): void {
  if (event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest("a, button, [role='button'], input, select, textarea"))
    return;
  if ((viewMode || props.showBackText) && hasSelectedText(event.currentTarget)) return;
  if (!viewMode) {
    if (props.showBackText) props.onAnswerClick?.();
    else props.onFrontClick?.();
    return;
  }
  if (event.target instanceof Element && event.target.closest("[data-study-front-content]")) props.onToggleViewMode();
}

// A swipe starts after 10px, but a finger that returns to cancel it rarely lands that close to its start.
const minimumSwipeReleaseDistance = 25;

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
  // react-swipeable keeps a swipe that a second finger joined and reports it when a finger lifts, so a pinch that
  // follows a one-finger move would still rate or advance the Card. The mark lasts until the next gesture starts.
  const touchJoinedBySecondFinger = React.useRef(false);
  // The Card sees a second finger on itself. The player sees one on the toolbar or the control dock, which are
  // siblings of the Card. One that lands elsewhere shows up in the first finger's next move on the Card.
  const markSecondFinger = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length > 1) touchJoinedBySecondFinger.current = true;
  };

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
  const promptFits = () => {
    const surface = surfaceRef.current;
    return surface === null || surface.scrollHeight <= surface.clientHeight;
  };
  const allowHorizontalSwipe = !viewMode && (!props.showBackText || props.allowBackHorizontalSwipe);
  const swipeHandlers = useSwipeable({
    onSwiped: ({ absX, absY, dir, event }) => {
      suppressTrailingCardClick();
      // The same mouse drag that selects answer text must not move to another card and lose the selection.
      if (event.type === "mouseup" && props.showBackText && hasSelectedText(surfaceRef.current)) return;
      // react-swipeable reports every started swipe on release, however close to its start the pointer returned.
      if (Math.max(absX, absY) < minimumSwipeReleaseDistance) return;
      if (touchJoinedBySecondFinger.current) return;
      const allowed = dir === "Left" || dir === "Right" ? allowHorizontalSwipe : allowVerticalSwipe && promptFits();
      if (allowed) props[`onSwipe${dir}`]?.();
    },
    // react-swipeable calls this only for a one-finger touch or a mouse press, so it starts a new gesture.
    onTouchStartOrOnMouseDown: () => {
      touchJoinedBySecondFinger.current = false;
    },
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
    playerTouchStartCapture: markSecondFinger,
    surfaceHandlers: {
      ...swipeHandlers,
      onClickCapture: stopTrailingCardClick,
      onClick: (event: React.MouseEvent<HTMLDivElement>) => clickCardSurface(event, viewMode, props),
      onMouseDown: startPrimaryMouseSwipe,
      onTouchMove: markSecondFinger,
    },
  };
};

export const CardPlayer: React.FC<CardPlayerProps> = (props) => {
  const { t } = useTranslation();
  const viewMode = props.viewMode && !props.showBackText;
  const [studyActionsOpen, setStudyActionsOpen] = React.useState(false);
  const openActionsWrap = studyActionsOpen
    ? openActionsWrapClasses[props.editLink !== undefined ? "withEditLink" : "withoutEditLink"]
    : undefined;
  const readingSurface = getReadingSurface(
    viewMode,
    props.showBackText,
    props.answerLabel ?? t("studySession.answerAria"),
    t("studySession.frontAria"),
    openActionsWrap?.readingSurface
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
  const { playerTouchStartCapture, surfaceHandlers: cardGestureHandlers } = useCardSurfaceGestures(
    surfaceRef,
    viewMode,
    props
  );

  return (
    <div
      onTouchStartCapture={playerTouchStartCapture}
      className={cx(
        "relative flex h-full min-h-0 flex-1 flex-col bg-canvas text-ink",
        viewMode && "short-screen:overflow-y-auto"
      )}
      style={studyLayoutStyles}
    >
      {!props.showBackText ? (
        <StudyToolbar
          {...props}
          helpTriggerRef={helpTriggerRef}
          open={studyActionsOpen}
          onToggleOpen={() => setStudyActionsOpen((open) => !open)}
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
          cardOverlayWrapClassName={openActionsWrap?.cardOverlay}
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
