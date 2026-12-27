import cx from "classnames";
import * as React from "react";
import { AiOutlineClose } from "react-icons/ai";
import { useTranslation } from "react-i18next";

import { focusableElementSelector } from "@/shared/lib/focusableElementSelector";
import { trapTabFocus } from "@/shared/lib/trapTabFocus";
import { Button } from "@/shared/ui/button";
import { useToastModalFocusTarget } from "@/shared/ui/toast";

export interface CardAnswerPreviewProps {
  title: string;
  children: React.ReactNode;
  editDisabled?: boolean | undefined;
  onEdit: () => void;
  onClose: () => void;
  restoreTriggerFocus: () => void;
}

type CardSide = "front" | "back";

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

export const CardAnswerPreview: React.FC<CardAnswerPreviewProps> = ({
  title,
  children,
  editDisabled,
  onEdit,
  onClose,
  restoreTriggerFocus,
}) => {
  const { t } = useTranslation();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const answerRef = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  // The row that opened the card already shows its front.
  const [side, setSide] = React.useState<CardSide>("back");
  const restoreFocus = React.useEffectEvent(restoreTriggerFocus);
  useToastModalFocusTarget(dialogRef, closeRef);

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Rendered code and formulas need explicit keyboard targets across browsers.
    for (const scroller of dialog.querySelectorAll<HTMLElement>("pre:has(code), .katex-display")) {
      scroller.tabIndex = 0;
    }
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
      "min-h-0 flex-1 select-text overflow-auto overscroll-contain focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-[-2px]",
  });

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      className="fixed inset-0 m-auto h-[calc(100dvh_-_2rem)] max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-content flex-col overflow-hidden overscroll-contain rounded-surface border border-border bg-surface-elevated p-0 text-ink shadow-elevated backdrop:bg-canvas/70 open:flex"
      onKeyDown={handleTab}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {/* With large text the actions wrap instead of shrinking. */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-study-inline py-1">
        <SideTabs id={id} side={side} onSelect={setSide} />
        <div className="ml-auto flex gap-2">
          <Button variant="quiet" size="sm" disabled={Boolean(editDisabled)} onClick={onEdit}>
            {t("cardList.actions.edit")}
          </Button>
          <button
            ref={closeRef}
            type="button"
            aria-label={t("cardList.closeCard")}
            title={t("cardList.closeCard")}
            className="inline-flex size-touch items-center justify-center rounded-control border border-border text-ink hover:bg-surface-muted"
            onClick={onClose}
          >
            <AiOutlineClose aria-hidden="true" />
          </button>
        </div>
      </div>
      <div {...panel("front")}>
        <p className="whitespace-pre-wrap break-words px-study-inline py-section-gap text-title font-bold">{title}</p>
      </div>
      <div ref={answerRef} {...panel("back")}>
        {children}
      </div>
    </dialog>
  );
};
