import { useEffect, useRef, type FC } from "react";
import { AiOutlineCheck } from "react-icons/ai";
import { useTranslation } from "react-i18next";

import { Button } from "@/shared/ui/button";

export interface StudyCompletionProps {
  cardCount: number;
  /** Review counts with the schedule on, eligible Cards with it off, or nothing left to study. */
  next: { status: "review"; due: number; new: number } | { status: "study" } | { status: "done" };
  onClickBack: () => void;
  onClickStudyNext: () => void;
}

export const StudyCompletion: FC<StudyCompletionProps> = ({ cardCount, next, onClickBack, onClickStudyNext }) => {
  const { t } = useTranslation();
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
      {/* Stays mounted so screen readers announce counts that change while the screen is open. */}
      <p role="status" className="mt-1 text-body text-ink-muted">
        {next.status === "review" ? t("studySession.completion.remaining", { due: next.due, new: next.new }) : null}
        {next.status === "done" ? t("studySession.completion.nothingLeft") : null}
      </p>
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
