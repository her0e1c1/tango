/**
 * @file Renders a responsive deck card with one primary action: study, or add cards to an empty deck.
 */

import cx from "classnames";
import * as React from "react";
import { FiArrowRight, FiBookOpen, FiLayers, FiPlay, FiPlus } from "react-icons/fi";
import { useTranslation } from "react-i18next";

import type { Deck, DeckId } from "@/entities/deck";
import type { StudySession } from "@/entities/study-session";
import { getDateTimeFormat } from "@/shared/lib/intlFormat";

import { DeckActionsMenu } from "./DeckActionsMenu";

export interface DeckListCardActions {
  onClickName: (id: DeckId) => void;
  onClickView: (id: DeckId) => void;
  onClickContinue: (id: DeckId) => void;
  onClickStudy: (id: DeckId) => void;
  onClickAddCards: (id: DeckId) => void;
  onClickRestart: (id: DeckId) => void;
  onClickHistory: (id: DeckId) => void;
  onClickDownload: (id: DeckId) => void;
  onClickEdit: (id: DeckId) => void;
  onClickDelete: (id: DeckId) => void;
  isPending?: (id: DeckId) => boolean;
  continuingDeckId?: DeckId | undefined;
}

interface DeckListCardMenuState {
  openMenuDeckId?: DeckId | undefined;
  onToggleMenu: (id: DeckId) => void;
  onCloseMenu: () => void;
}

/** The control that had focus when its card was removed. */
export interface LostDeckFocus {
  deckId: DeckId;
  controlName: string | null;
}

export interface DeckListCardProps extends DeckListCardActions, DeckListCardMenuState {
  deck: Deck;
  cardCount: number;
  studySession?: StudySession;
  review?: { due: number; new: number; nextDueAt: number | undefined };
  /** Shared by the cards of one list, so that focus follows a Deck into the card that replaces this one. */
  lostFocusRef?: React.RefObject<LostDeckFocus | undefined>;
}

const DeckReviewStatus: React.FC<{
  cardCount: number;
  due: number;
  newCount: number;
  nextDueAt: number | undefined;
}> = ({ cardCount, due, newCount, nextDueAt }) => {
  const { t, i18n } = useTranslation();
  if (due + newCount > 0) return <p>{t("deckList.reviewCounts", { due, new: newCount })}</p>;

  const note =
    cardCount === 0
      ? t("deckList.noHeldCards")
      : nextDueAt === undefined
        ? t("deckList.noFilterMatches")
        : t("deckList.nextReview", {
            date: getDateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" }).format(nextDueAt),
          });

  return (
    <details>
      <summary className="min-h-touch cursor-pointer content-center rounded-control">
        {t("deckList.noReviewCards")}
      </summary>
      <p className="mt-2">{note}</p>
    </details>
  );
};

function getStudyProgressWidth(session: StudySession) {
  const ratio = session.cardOrderIds.length === 0 ? 0 : session.currentIndex / session.cardOrderIds.length;
  return `${String(ratio * 100)}%`;
}

const DeckCounts: React.FC<{
  statusId: string;
  progressId: string;
  cardCount: number;
  review: DeckListCardProps["review"];
  studySession: StudySession | undefined;
}> = ({ statusId, progressId, cardCount, review, studySession }) => {
  const { t } = useTranslation();
  return (
    <>
      <p id={statusId} className="flex items-center gap-1.5">
        <FiLayers aria-hidden="true" />
        <span>{t("deckList.cardCount", { count: cardCount })}</span>
      </p>
      {studySession != null && (
        <p id={progressId} className="font-medium text-accent-primary">
          {t("deckList.studyPosition", {
            position: studySession.currentIndex + 1,
            total: studySession.cardOrderIds.length,
          })}
        </p>
      )}
      {review !== undefined && (
        <div className="w-full">
          <DeckReviewStatus cardCount={cardCount} due={review.due} newCount={review.new} nextDueAt={review.nextDueAt} />
        </div>
      )}
      {studySession != null && (
        <div aria-hidden="true" className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-accent-primary/15">
          <div
            className="h-full rounded-full bg-accent-primary"
            style={{ width: getStudyProgressWidth(studySession) }}
          />
        </div>
      )}
    </>
  );
};

function getStudyAction(active: boolean, review: DeckListCardProps["review"]) {
  if (active) return "continue";
  if (review?.due) return "review";
  if (review?.new) return "studyNew";
  return "study";
}

const deckActionClassName =
  "inline-flex min-h-touch items-center justify-center gap-2 rounded-control px-4 py-2 text-body font-semibold hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50 forced-colors:border";

const DeckStudyAction: React.FC<{
  deckName: string;
  active: boolean;
  review: DeckListCardProps["review"];
  continuing: boolean;
  disabled: boolean;
  onClick: () => void;
}> = ({ deckName, active, review, continuing, disabled, onClick }) => {
  const { t } = useTranslation();
  const studyAction = getStudyAction(active, review);
  const pendingId = React.useId();
  return (
    <>
      <button
        type="button"
        aria-label={t(`deckList.${studyAction}Deck`, { deckName })}
        className={cx(
          deckActionClassName,
          active ? "w-full bg-accent-primary text-ink-inverse" : "bg-accent-primary/10 text-accent-primary"
        )}
        onClick={onClick}
        aria-busy={continuing}
        aria-describedby={continuing ? pendingId : undefined}
        disabled={disabled}
      >
        {active ? <FiPlay aria-hidden="true" fill="currentColor" /> : null}
        {t(`deckList.${studyAction}`)}
        {!active && <FiArrowRight aria-hidden="true" />}
      </button>
      <p id={pendingId} role="status" className={continuing ? "mt-1 text-caption text-ink-muted" : "sr-only"}>
        {continuing ? t("deckList.continuing") : ""}
      </p>
    </>
  );
};

const activeLayout = {
  row: "flex-col gap-3 @xl:flex-row @xl:items-center @xl:gap-8",
  counts: "@xl:flex-1",
  action: "@xl:w-48",
};
// The action moves to its own line when its label does not fit beside the counts.
const inactiveLayout = {
  row: "flex-wrap items-center gap-x-3 gap-y-2",
  counts: "flex-1 basis-28",
  action: "ml-auto",
};

const getControlName = (control: Element) => control.getAttribute("aria-label") ?? control.textContent;

/** Each group of the list renders its own cards, so a Deck that changes its group gets a new card in the same render. */
const useDeckFocus = (deckId: DeckId, lostFocusRef: DeckListCardProps["lostFocusRef"]) => {
  const cardRef = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const card = cardRef.current;
    if (card === null || lostFocusRef === undefined) return;
    const lost = lostFocusRef.current;
    if (lost?.deckId === deckId) {
      lostFocusRef.current = undefined;
      const controls = Array.from(card.querySelectorAll("button"));
      // Only the main action, which is last, changes its name with the group.
      const control = controls.find((candidate) => getControlName(candidate) === lost.controlName) ?? controls.at(-1);
      if (document.activeElement === document.body) control?.focus();
    }
    return () => {
      const control = document.activeElement;
      if (control !== null && card.contains(control)) {
        lostFocusRef.current = { deckId, controlName: getControlName(control) };
      }
    };
  }, [deckId, lostFocusRef]);
  return cardRef;
};

export const DeckListCard: React.FC<DeckListCardProps> = (props) => {
  const { t } = useTranslation();
  const { deck, studySession, review } = props;
  const cardRef = useDeckFocus(deck.id, props.lostFocusRef);
  const active = studySession != null;
  const pending = props.isPending?.(deck.id) ?? false;
  const continuing = props.continuingDeckId === deck.id;
  const controlsDisabled = pending || continuing;
  const withId = (action: (id: DeckId) => void) => () => action(deck.id);
  const statusId = React.useId();
  const progressId = React.useId();
  const layout = active ? activeLayout : inactiveLayout;

  return (
    <article
      ref={cardRef}
      aria-label={deck.name}
      aria-busy={pending}
      className={cx(
        "@container relative flex min-w-0 flex-col gap-1 rounded-surface border px-4 py-3 shadow-surface sm:p-5",
        active ? "border-accent-primary/40 only:col-span-full" : "border-border",
        pending ? "bg-surface-muted" : "bg-surface"
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        {active && (
          <span
            aria-hidden="true"
            className="mr-2 mt-1 hidden size-14 shrink-0 items-center justify-center rounded-surface bg-accent-primary text-ink-inverse @xl:flex"
          >
            <FiBookOpen size={28} />
          </span>
        )}
        <button
          type="button"
          aria-label={t("deckList.openCards", { deckName: deck.name })}
          aria-describedby={active ? `${statusId} ${progressId}` : statusId}
          className="min-h-touch min-w-0 flex-1 break-words rounded-control text-left text-body font-semibold text-ink @xl:text-lg hover:text-accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          onClick={withId(props.onClickName)}
          disabled={controlsDisabled}
        >
          {deck.name}
        </button>
        <DeckActionsMenu
          deckName={deck.name}
          open={props.openMenuDeckId === deck.id}
          disabled={controlsDisabled}
          onToggle={withId(props.onToggleMenu)}
          onClose={props.onCloseMenu}
          onView={withId(props.onClickView)}
          {...(active ? { onRestart: withId(props.onClickRestart) } : {})}
          onHistory={withId(props.onClickHistory)}
          onDownload={withId(props.onClickDownload)}
          onEdit={withId(props.onClickEdit)}
          onDelete={withId(props.onClickDelete)}
        />
      </div>
      <div className={cx("mt-auto flex", layout.row)}>
        <div
          className={cx("flex min-w-0 flex-wrap justify-between gap-x-3 text-caption text-ink-muted", layout.counts)}
        >
          <DeckCounts
            statusId={statusId}
            progressId={progressId}
            cardCount={props.cardCount}
            review={review}
            studySession={studySession}
          />
        </div>

        <div className={layout.action}>
          {!active && props.cardCount === 0 ? (
            <button
              type="button"
              aria-label={t("deckList.addCardsDeck", { deckName: deck.name })}
              className={cx(deckActionClassName, "bg-accent-primary/10 text-accent-primary")}
              onClick={withId(props.onClickAddCards)}
              disabled={controlsDisabled}
            >
              <FiPlus aria-hidden="true" />
              {t("deckList.addCards")}
            </button>
          ) : (
            <DeckStudyAction
              deckName={deck.name}
              active={active}
              review={review}
              continuing={continuing}
              disabled={controlsDisabled || (active && props.continuingDeckId !== undefined)}
              onClick={withId(active ? props.onClickContinue : props.onClickStudy)}
            />
          )}
        </div>
      </div>
    </article>
  );
};
