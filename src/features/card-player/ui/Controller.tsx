import cx from "classnames";
import type * as React from "react";
import { AiOutlinePause, AiOutlineCaretRight } from "react-icons/ai";
import { useTranslation } from "react-i18next";
import { getNumberFormat } from "@/shared/lib/intlFormat";
import { Slider } from "@/shared/ui/forms";

export interface ControllerProps {
  // The slider ignores input but keeps focus while disabled. A native `disabled` would drop focus to the page, where the
  // next arrow key rates the Card.
  disabled?: boolean;
  autoPlay?: boolean;
  progressLabel?: string;
  index?: number;
  numberOfCards?: number;
  onToggleAutoPlay?: () => void;
  onChange?: (index: number) => void;
}

export const Controller: React.FC<ControllerProps> = (props) => {
  const { t, i18n } = useTranslation();
  const numbers = getNumberFormat(i18n.language);
  const numberOfCards = props.numberOfCards ?? 0;
  const index = props.index ?? 0;
  const autoPlay = props.autoPlay ?? false;

  return (
    <div className="mx-auto flex w-full max-w-content items-center gap-2 short-screen:flex-1">
      <button
        type="button"
        disabled={props.disabled}
        aria-label={autoPlay ? t("studySession.controller.pause") : t("studySession.controller.play")}
        aria-pressed={autoPlay}
        className={cx(
          "inline-flex size-touch shrink-0 items-center justify-center rounded-control bg-surface-muted/60 text-ink-muted transition-colors duration-fast ease-calm hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
          autoPlay && "bg-surface-muted text-ink"
        )}
        onClick={props.onToggleAutoPlay}
      >
        {autoPlay ? (
          <AiOutlinePause aria-hidden="true" className="text-xl" />
        ) : (
          <AiOutlineCaretRight aria-hidden="true" className="text-xl" />
        )}
      </button>
      <div className="min-w-0 flex-1 short-screen:min-w-16">
        <Slider
          min={0}
          max={Math.max(numberOfCards - 1, 0)}
          disabled={numberOfCards === 0 || index >= numberOfCards}
          aria-disabled={props.disabled ?? false}
          value={String(index)}
          aria-label={props.progressLabel ?? t("studySession.controller.progress")}
          aria-valuetext={t("studySession.controller.progressValue", {
            current: Math.min(index + 1, numberOfCards),
            total: numberOfCards,
          })}
          onChange={(e) => {
            if (!props.disabled) props.onChange?.(Number.parseInt(e.target.value, 10));
          }}
        />
      </div>
      {index < numberOfCards ? (
        <span className="min-w-16 text-right short-screen:min-w-0 short-screen:whitespace-nowrap text-caption font-bold tabular-nums text-ink">
          {`${numbers.format(index + 1)} / ${numbers.format(numberOfCards)}`}
        </span>
      ) : null}
    </div>
  );
};
