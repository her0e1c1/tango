import type * as React from "react";
import { useId } from "react";
import { AiOutlineArrowUp, AiOutlineArrowDown, AiOutlineArrowLeft, AiOutlineArrowRight } from "react-icons/ai";
import { useTranslation } from "react-i18next";
import type { SwipeDirection } from "@/entities/preference";

const directions: SwipeDirection[] = ["cardSwipeLeft", "cardSwipeUp", "cardSwipeDown", "cardSwipeRight"];
const icons = {
  cardSwipeUp: AiOutlineArrowUp,
  cardSwipeDown: AiOutlineArrowDown,
  cardSwipeLeft: AiOutlineArrowLeft,
  cardSwipeRight: AiOutlineArrowRight,
};
const labelKeys = {
  cardSwipeUp: "studySession.swipeActions.up",
  cardSwipeDown: "studySession.swipeActions.down",
  cardSwipeLeft: "studySession.swipeActions.left",
  cardSwipeRight: "studySession.swipeActions.right",
} as const;

export interface SwipeButtonListProps {
  disabled?: boolean;
  captions?: Partial<Record<SwipeDirection, string>>;
  hints?: Partial<Record<SwipeDirection, string>>;
  labels?: Partial<Record<SwipeDirection, string>>;
  disabledDirections?: Partial<Record<SwipeDirection, boolean>>;
  onClickUp?: () => void;
  onClickDown?: () => void;
  onClickLeft?: () => void;
  onClickRight?: () => void;
}

export const SwipeButtonList: React.FC<SwipeButtonListProps> = (props) => {
  const { t } = useTranslation();
  const id = useId();
  const clickHandlers = {
    cardSwipeUp: props.onClickUp,
    cardSwipeDown: props.onClickDown,
    cardSwipeLeft: props.onClickLeft,
    cardSwipeRight: props.onClickRight,
  };

  return (
    // The touch size grows with the text size: below 12.5rem, four such buttons and their gaps do not fit in one row.
    <fieldset className="mx-auto grid w-full max-w-content grid-cols-4 gap-2 border-0 p-0 @max-[12.5rem]:grid-cols-2 short-screen:w-auto short-screen:flex-initial short-screen:grid-cols-[repeat(4,minmax(var(--spacing-touch),auto))]">
      <legend className="sr-only">{t("studySession.swipeActions.legend")}</legend>
      {directions.map((d) => {
        const Icon = icons[d];
        return (
          <button
            type="button"
            aria-label={props.labels?.[d] ?? t(labelKeys[d])}
            aria-describedby={
              [props.captions?.[d] && `${id}-${d}-caption`, props.hints?.[d] && `${id}-${d}-hint`]
                .filter(Boolean)
                .join(" ") || undefined
            }
            key={d}
            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-control border border-border bg-surface-muted/60 text-ink transition-colors duration-fast ease-calm hover:border-accent-primary hover:bg-accent-primary/10 hover:text-accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50"
            disabled={props.disabled || props.disabledDirections?.[d]}
            onClick={() => clickHandlers[d]?.()}
          >
            <span className="flex flex-col items-center justify-center gap-1 short-screen:min-w-0 short-screen:gap-0">
              <span className="text-2xl sm:text-3xl short-screen:text-xl/5">
                <Icon aria-hidden="true" />
              </span>
              {props.captions?.[d] ? (
                <span
                  id={`${id}-${d}-caption`}
                  className="text-caption short-screen:max-w-full short-screen:truncate short-screen:leading-4"
                >
                  {props.captions[d]}
                </span>
              ) : null}
              {props.hints?.[d] ? (
                <span
                  id={`${id}-${d}-hint`}
                  className="text-caption leading-tight text-ink-muted short-screen:max-w-full short-screen:truncate short-screen:leading-4"
                >
                  {props.hints[d]}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
};
