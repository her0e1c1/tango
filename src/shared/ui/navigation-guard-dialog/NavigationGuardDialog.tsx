import * as React from "react";
import { useTranslation } from "react-i18next";

import { useModalKeyboard } from "../../lib/useModalKeyboard";
import { Button } from "../button";
import { useToastModalFocusTarget } from "../toast";

interface NavigationGuardDialogProps {
  description?: React.ReactNode;
  pending?: boolean | undefined;
  onDiscardChanges: () => void;
  onKeepEditing: () => void;
}

export const NavigationGuardDialog: React.FC<NavigationGuardDialogProps> = ({
  description,
  pending,
  onDiscardChanges,
  onKeepEditing,
}) => {
  const { t } = useTranslation();
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const keepEditingRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const descriptionId = React.useId();
  useToastModalFocusTarget(dialogRef, keepEditingRef);

  React.useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    keepEditingRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, []);

  useModalKeyboard(dialogRef, onKeepEditing);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-canvas/70 px-shell-gutter py-6">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-reading rounded-surface border border-border bg-surface-elevated p-4 text-ink shadow-elevated sm:p-6"
      >
        <h2 id={titleId} className="text-title font-bold">
          {t("navigationGuard.title")}
        </h2>
        <p id={descriptionId} className="mt-4 text-body text-ink-muted">
          {pending ? t("navigationGuard.pending") : (description ?? t("navigationGuard.description"))}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={keepEditingRef}
            type="button"
            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-control border border-border bg-transparent px-4 py-2 font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            onClick={onKeepEditing}
          >
            {t("navigationGuard.keepEditing")}
          </button>
          <Button variant="destructive" disabled={Boolean(pending)} onClick={onDiscardChanges}>
            {t("navigationGuard.discard")}
          </Button>
        </div>
      </div>
    </div>
  );
};
