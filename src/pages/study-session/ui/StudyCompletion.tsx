import cx from "classnames";
import { useEffect, useRef, type FC } from "react";
import { AiOutlineCheck } from "react-icons/ai";
import { useTranslation } from "react-i18next";

import type { StudyRating } from "@/entities/study-answer";
import { getDateTimeFormat } from "@/shared/lib/intlFormat";
import { Button } from "@/shared/ui/button";

const ratingLabels = [
  ["again", "studySession.actionLabels.RateAgain"],
  ["hard", "studySession.actionLabels.RateHard"],
  ["good", "studySession.actionLabels.RateGood"],
  ["easy", "studySession.actionLabels.RateEasy"],
] as const;

export interface StudyCompletionProps {
  cardCount: number;
  /** Cards per rating in this session, or undefined while the saved answers are unknown. */
  ratings: Record<StudyRating, number> | undefined;
  /** Review counts with the schedule on, eligible Cards with it off, or nothing left until the next review, if any. */
  next:
    | { status: "review"; due: number; new: number }
    | { status: "study" }
    | { status: "done"; nextDueAt: number | undefined };
  onClickBack: () => void;
  onClickStudyNext: () => void;
}

export const StudyCompletion: FC<StudyCompletionProps> = ({
  cardCount,
  ratings,
  next,
  onClickBack,
  onClickStudyNext,
}) => {
  const { t, i18n } = useTranslation();
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // The swipe control disappears asynchronously, so focus the result to make the transition perceivable.
    titleRef.current?.focus();
  }, []);

  return (
    <section
      aria-labelledby="study-completion-title"
      className="mx-auto w-full max-w-reading rounded-surface border border-border bg-surface p-6 text-center text-ink shadow-surface"
    >
      <span
        className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-accent-secondary/10 text-accent-secondary"
        aria-hidden="true"
      >
        <AiOutlineCheck className="text-2xl" />
      </span>
      <p className="text-caption font-bold uppercase tracking-wider text-accent-secondary">
        {t("studySession.completion.eyebrow")}
      </p>
      <h1
        ref={titleRef}
        id="study-completion-title"
        tabIndex={-1}
        className="mx-auto mt-3 w-fit rounded-control px-2 text-balance text-display font-bold"
      >
        {t("studySession.completion.title")}
      </h1>
      <p className="mt-3 text-body text-ink-muted">{t("studySession.completion.summary", { count: cardCount })}</p>
      {/* The tiles keep their place while the counts load, so the buttons below never move under a tap. */}
      <ul
        aria-label={t("studySession.completion.ratings")}
        className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(3rem,1fr))] gap-2"
      >
        {ratingLabels.map(([rating, label]) => (
          <li
            key={rating}
            className={cx(
              "min-w-0 rounded-control border px-1 py-2",
              rating === "again" && ratings?.again
                ? "border-danger/30 bg-danger/5 text-danger"
                : "border-border bg-surface-muted/60 text-ink"
            )}
          >
            <p className="text-title font-bold">
              {ratings?.[rating] ?? (
                <>
                  <span aria-hidden="true">–</span>
                  <span className="sr-only">{t("studySession.completion.ratingUnknown")}</span>
                </>
              )}
            </p>
            <p className="break-words text-caption">{t(label)}</p>
          </li>
        ))}
      </ul>
      {/* Stays mounted so screen readers announce what remains when it changes while the screen is open. */}
      <div role="status" className="mt-2 text-body text-ink-muted">
        {next.status === "review" ? (
          <p>{t("studySession.completion.remaining", { due: next.due, new: next.new })}</p>
        ) : null}
        {next.status === "done" ? (
          <>
            <p>{t("studySession.completion.nothingLeft")}</p>
            {next.nextDueAt === undefined ? null : (
              <p className="text-balance">
                {t("studyStart.nextReview", {
                  date: getDateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" }).format(
                    next.nextDueAt
                  ),
                })}
              </p>
            )}
          </>
        ) : null}
      </div>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Button variant="primary" size="lg" onClick={onClickBack}>
          {t("studySession.completion.back")}
        </Button>
        {next.status === "done" ? null : (
          <Button variant="quiet" size="lg" onClick={onClickStudyNext}>
            {t("studySession.completion.studyNext")}
          </Button>
        )}
      </div>
    </section>
  );
};
