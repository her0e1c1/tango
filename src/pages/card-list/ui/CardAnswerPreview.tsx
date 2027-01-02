import cx from "classnames";
import * as React from "react";
import { AiOutlineClose, AiOutlineLeft, AiOutlineRight } from "react-icons/ai";
import { useTranslation } from "react-i18next";

import type { CardId } from "@/entities/card";
import { focusableElementSelector } from "@/shared/lib/focusableElementSelector";
import { getDateTimeFormat, getNumberFormat } from "@/shared/lib/intlFormat";
import { trapTabFocus } from "@/shared/lib/trapTabFocus";
import { Button } from "@/shared/ui/button";
import { TagLabel } from "@/shared/ui/content";
import { useToastModalFocusTarget } from "@/shared/ui/toast";

import { getCardLabel } from "./getCardLabel";

interface CardPosition {
  current: number;
  total: number;
  previousId: CardId | undefined;
  nextId: CardId | undefined;
}

interface CardStudyState {
  retrievability: number;
  dueAt: number;
  isDue: boolean;
}

type CardSide = "front" | "back";

export interface CardAnswerPreviewProps {
  cardId: CardId;
  title: string;
  /** Rendered front that replaces the plain title. Leave undefined to show the title as it was typed. */
  front?: React.ReactNode;
  tags: string[];
  /** Leave undefined for a Card that has not been rated yet. */
  studyState?: CardStudyState | undefined;
  children: React.ReactNode;
  editDisabled?: boolean | undefined;
  onEdit: (side: CardSide) => void;
  onClose: () => void;
  /** Leave undefined for a Card that is no longer in the list. */
  position?: CardPosition | undefined;
  onShowCard: (id: CardId) => void;
  restoreTriggerFocus: () => void;
}

const SideTabs: React.FC<{ id: string; side: CardSide; onSelect: (side: CardSide) => void }> = ({
  id,
  side,
  onSelect,
}) => {
  const { t } = useTranslation();
  const frontRef = React.useRef<HTMLButtonElement>(null);
  const backRef = React.useRef<HTMLButtonElement>(null);
  const tabs = [
    { value: "front", label: t("cardForm.front.title") },
    { value: "back", label: t("cardForm.backSide.title") },
  ] as const;

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!["Home", "End", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    const next = event.key === "Home" || (event.key !== "End" && side === "back") ? "front" : "back";
    event.preventDefault();
    onSelect(next);
    (next === "front" ? frontRef : backRef).current?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={t("cardForm.content")}
      className="flex max-w-36 flex-auto gap-1 rounded-control bg-surface-muted p-1"
    >
      {tabs.map(({ value, label }) => (
        <button
          key={value}
          ref={value === "front" ? frontRef : backRef}
          type="button"
          role="tab"
          id={`${id}-${value}-tab`}
          aria-controls={`${id}-${value}`}
          aria-selected={side === value}
          tabIndex={side === value ? 0 : -1}
          className={cx(
            "min-h-touch flex-1 rounded-control border px-2 text-body font-semibold",
            side === value
              ? "border-accent-primary bg-surface text-accent-primary shadow-surface"
              : "border-transparent text-ink-muted hover:bg-surface"
          )}
          onClick={() => onSelect(value)}
          onKeyDown={handleKeyDown}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

const CardStatus: React.FC<{ studyState: CardStudyState | undefined; position: CardPosition | undefined }> = ({
  studyState,
  position,
}) => {
  const { t, i18n } = useTranslation();
  const numbers = getNumberFormat(i18n.language);
  return (
    <div className="flex shrink-0 justify-between gap-4 border-t border-border px-study-inline py-2 text-caption text-ink-muted">
      <div className="flex min-w-0 flex-wrap gap-x-4">
        {studyState === undefined ? (
          <p>{t("cardList.card.notStudied")}</p>
        ) : (
          <>
            <p>
              {t("memory.retrievability")}:{" "}
              {getNumberFormat(i18n.language, { style: "percent" }).format(studyState.retrievability)}
            </p>
            <p>
              {t("memory.nextReview")}:{" "}
              {getDateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" }).format(studyState.dueAt)}
              {studyState.isDue ? ` · ${t("memory.due")}` : ""}
            </p>
          </>
        )}
      </div>
      <p aria-live="polite" aria-atomic="true" className="shrink-0">
        {position !== undefined && `${numbers.format(position.current)} / ${numbers.format(position.total)}`}
      </p>
    </div>
  );
};

const iconButtonClass =
  "inline-flex size-touch items-center justify-center rounded-control border border-border text-ink hover:bg-surface-muted aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const CardNavigation: React.FC<{
  position: CardPosition | undefined;
  side: CardSide;
  onSelectSide: (side: CardSide) => void;
  onShowCard: (id: CardId) => void;
}> = ({ position, side, onSelectSide, onShowCard }) => {
  const { t } = useTranslation();
  const move = (label: string, target: CardId | undefined, icon: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      // A disabled button would drop keyboard focus at either end of the list.
      aria-disabled={target === undefined}
      className={iconButtonClass}
      onClick={() => {
        if (target !== undefined) onShowCard(target);
      }}
    >
      {icon}
    </button>
  );
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-border px-study-inline py-1">
      {move(t("deckView.previous"), position?.previousId, <AiOutlineLeft aria-hidden="true" />)}
      {/* The tabs are out of a thumb's reach, so the same choice is repeated between the two arrows. */}
      <Button
        variant={side === "front" ? "primary" : "quiet"}
        className="flex-1"
        onClick={() => onSelectSide(side === "front" ? "back" : "front")}
      >
        {side === "front" ? t("cardList.showBack") : t("cardList.showFront")}
      </Button>
      {move(t("deckView.next"), position?.nextId, <AiOutlineRight aria-hidden="true" />)}
    </div>
  );
};

export const CardAnswerPreview: React.FC<CardAnswerPreviewProps> = ({
  cardId,
  title,
  front,
  tags,
  studyState,
  children,
  editDisabled,
  onEdit,
  onClose,
  position,
  onShowCard,
  restoreTriggerFocus,
}) => {
  const { t } = useTranslation();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const frontRef = React.useRef<HTMLDivElement>(null);
  const answerRef = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  // The row that opens the preview already shows the front.
  const [side, setSide] = React.useState<CardSide>("back");
  const restoreFocus = React.useEffectEvent(restoreTriggerFocus);
  useToastModalFocusTarget(dialogRef, closeRef);

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    answerRef.current?.focus();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      // Wait for the list's DOM and refs to settle; Strict Mode also cleans up a still-mounted dialog.
      queueMicrotask(() => {
        if (!dialog.isConnected) restoreFocus();
      });
    };
  }, []);

  React.useLayoutEffect(() => {
    // Rendered code and formulas need explicit keyboard targets across browsers.
    for (const scroller of bodyRef.current?.querySelectorAll<HTMLElement>("pre:has(code), .katex-display") ?? []) {
      scroller.tabIndex = 0;
    }
  }, [cardId, side]);

  React.useLayoutEffect(() => {
    // An arrow key replaces the focused text, so the next Card's text takes the focus and the next key.
    if (document.activeElement === document.body) frontRef.current?.focus();
  }, [cardId]);

  const selectSide = (next: CardSide) => {
    setSide(next);
    // Both sides share one scroll position on a short screen.
    if (bodyRef.current !== null) bodyRef.current.scrollTop = 0;
  };

  const showCard = (next: CardId) => {
    // The reader has not seen the next question yet, so the answer must not come first.
    selectSide("front");
    onShowCard(next);
  };

  const handleArrow = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    // The tabs, and wide code and formulas inside the text, have their own use for these keys.
    if (event.target !== frontRef.current && event.target !== answerRef.current) return;
    // Shift extends a text selection.
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const target = event.key === "ArrowLeft" ? position?.previousId : position?.nextId;
    if (target !== undefined) showCard(target);
  };

  const handleTab = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab" || event.defaultPrevented) return;
    const dialog = dialogRef.current;
    if (dialog === null) return;
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>("*")).filter((element) => {
      if (
        element.getClientRects().length === 0 ||
        element.closest("[hidden], [inert]") ||
        element.getAttribute("tabindex") === "-1"
      )
        return false;
      if (element.matches(focusableElementSelector)) return true;
      // Keep native tab stops on other overflowing descendants without an explicit tabindex.
      const style = getComputedStyle(element);
      return (
        (element.scrollWidth > element.clientWidth && /^(auto|scroll)$/u.test(style.overflowX)) ||
        (element.scrollHeight > element.clientHeight && /^(auto|scroll)$/u.test(style.overflowY))
      );
    });
    trapTabFocus(event, focusable);
  };

  const panel = (value: CardSide) => ({
    role: "tabpanel",
    id: `${id}-${value}`,
    "aria-labelledby": `${id}-${value}-tab`,
    hidden: side !== value,
    // Each side owns keyboard scrolling independently of the header actions.
    tabIndex: 0,
    className:
      "min-h-0 flex-1 select-text overflow-auto overscroll-contain short-screen:overflow-visible focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-[-2px]",
  });

  return (
    <dialog
      ref={dialogRef}
      aria-label={getCardLabel(title)}
      className="fixed inset-0 m-auto h-[calc(100dvh_-_2rem)] max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-content flex-col overflow-hidden overscroll-contain rounded-surface border border-border bg-surface-elevated p-0 text-ink shadow-elevated backdrop:bg-canvas/70 open:flex"
      onKeyDown={(event) => {
        handleTab(event);
        handleArrow(event);
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {/* With large text the actions wrap instead of shrinking. */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-study-inline py-1">
        <SideTabs id={id} side={side} onSelect={selectSide} />
        <div className="ml-auto flex gap-2">
          <Button variant="quiet" size="sm" disabled={Boolean(editDisabled)} onClick={() => onEdit(side)}>
            {t("cardList.actions.edit")}
          </Button>
          <button
            ref={closeRef}
            type="button"
            aria-label={t("cardList.closeCard")}
            title={t("cardList.closeCard")}
            className={iconButtonClass}
            onClick={onClose}
          >
            <AiOutlineClose aria-hidden="true" />
          </button>
        </div>
      </div>
      {/* Short screens scroll the text and tags together, because fixed tags would leave the text only a few lines. */}
      <div
        ref={bodyRef}
        className="flex min-h-0 flex-1 flex-col overscroll-contain short-screen:block short-screen:overflow-y-auto"
      >
        {/* The keys start each Card at the top. The position between them stays mounted, so moving announces it. */}
        <React.Fragment key={cardId}>
          <div ref={frontRef} {...panel("front")}>
            {front === undefined ? (
              <p className="whitespace-pre-wrap break-words [unicode-bidi:plaintext] px-study-inline py-section-gap text-title font-bold">
                {title}
              </p>
            ) : (
              // Both sides can use the same footnote anchors, so a hidden front must not catch the back's links.
              side === "front" && front
            )}
          </div>
          <div ref={answerRef} {...panel("back")}>
            {children}
          </div>
        </React.Fragment>
        <CardStatus studyState={studyState} position={position} />
        {tags.length > 0 && (
          <ul
            key={`tags-${cardId}`}
            aria-label={t("cardForm.tags.title")}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users must be able to reach tags beyond the height limit.
            tabIndex={0}
            className="flex max-h-28 shrink-0 list-none flex-wrap gap-1 overflow-y-auto px-study-inline pb-2 short-screen:max-h-none"
          >
            {tags.map((tag) => (
              <li key={tag} className="flex min-w-0 max-w-full">
                <TagLabel label={tag} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <CardNavigation position={position} side={side} onSelectSide={selectSide} onShowCard={showCard} />
    </dialog>
  );
};
