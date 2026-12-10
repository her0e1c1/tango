import * as React from "react";
import { useTranslation } from "react-i18next";

import { focusableElementSelector } from "@/shared/lib/focusableElementSelector";
import { trapTabFocus } from "@/shared/lib/trapTabFocus";
import { Button } from "@/shared/ui/button";
import { useToastModalFocusTarget } from "@/shared/ui/toast";

export interface CardAnswerPreviewProps {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  restoreTriggerFocus: () => void;
}

export const CardAnswerPreview: React.FC<CardAnswerPreviewProps> = ({
  title,
  children,
  onClose,
  restoreTriggerFocus,
}) => {
  const { t } = useTranslation();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const titleId = React.useId();
  const restoreFocus = React.useEffectEvent(restoreTriggerFocus);
  useToastModalFocusTarget(dialogRef, titleRef);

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
    titleRef.current?.focus();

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
    if (document.activeElement === titleRef.current) {
      const target = event.shiftKey ? focusable.at(-1) : focusable[0];
      event.preventDefault();
      target?.focus();
      return;
    }
    trapTabFocus(event, focusable);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto h-[calc(100dvh_-_2rem)] max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-content flex-col overflow-hidden overscroll-contain rounded-surface border border-border bg-surface-elevated p-0 text-ink shadow-elevated backdrop:bg-canvas/70 open:flex"
      onKeyDown={handleTab}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="flex shrink-0 justify-end border-b border-border px-study-inline py-2">
        <Button variant="quiet" onClick={onClose}>
          {t("cardList.closeCard")}
        </Button>
      </div>
      <section
        aria-label={t("cardList.answer")}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: The card owns keyboard scrolling independently of Close.
        tabIndex={0}
        className="min-h-0 flex-1 select-text overflow-auto overscroll-contain focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-[-2px]"
      >
        {/* The front sits in the scrolling card, not a height-capped header, so a phone shows it at reading size. */}
        <h2
          ref={titleRef}
          id={titleId}
          tabIndex={-1}
          className="whitespace-pre-wrap break-words px-study-inline pt-section-gap text-display font-bold focus-visible:outline-none"
        >
          {title}
        </h2>
        {children}
      </section>
    </dialog>
  );
};
