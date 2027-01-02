import cx from "classnames";
import { useTranslation } from "react-i18next";
import { MdFlip } from "react-icons/md";

export interface StudySaveControlsProps {
  pending: boolean;
  showSkip?: boolean;
  answerShown?: boolean;
  onShowAnswer?: () => void;
  onSkip: () => void;
}

export function StudySaveControls({
  pending,
  showSkip = true,
  answerShown,
  onShowAnswer,
  onSkip,
}: StudySaveControlsProps) {
  const { t } = useTranslation();
  if (!pending && !showSkip && onShowAnswer === undefined) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 px-2">
      {pending ? (
        <p role="status" className="text-caption text-ink-muted">
          {t("studySession.savingAnswer")}
        </p>
      ) : null}
      {onShowAnswer !== undefined ? (
        <button
          type="button"
          onClick={onShowAnswer}
          className={cx(
            "inline-flex min-h-touch min-w-touch items-center justify-center gap-1.5 rounded-control border border-accent-primary bg-accent-primary px-4 text-caption font-bold text-ink-inverse shadow-surface hover:bg-accent-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus short-screen:max-[699px]:px-0",
            // The hidden button keeps its place, so a second tap on it cannot hit Skip or the progress slider.
            answerShown && "invisible"
          )}
        >
          <MdFlip aria-hidden="true" className="text-lg" />
          {/* Short screens keep every control in one row. Below 700px wide the label no longer fits that row, so it
              stays only as the accessible name. */}
          <span className="short-screen:max-[699px]:sr-only">{t("studySession.showAnswer")}</span>
        </button>
      ) : null}
      {showSkip ? (
        <button
          type="button"
          disabled={pending}
          onClick={onSkip}
          className="min-h-touch rounded-control px-3 text-caption font-bold text-accent-primary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
        >
          {t("studySession.skip")}
        </button>
      ) : null}
    </div>
  );
}
