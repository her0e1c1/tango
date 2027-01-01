import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "../button";
import { ModalDialog } from "../modal-dialog";

interface NavigationGuardDialogProps {
  title?: string;
  description?: React.ReactNode;
  keepEditingLabel?: string;
  discardLabel?: string;
  pending?: boolean | undefined;
  onDiscardChanges: () => void;
  onKeepEditing: () => void;
}

export const NavigationGuardDialog: React.FC<NavigationGuardDialogProps> = ({
  title,
  description,
  keepEditingLabel,
  discardLabel,
  pending,
  onDiscardChanges,
  onKeepEditing,
}) => {
  const { t } = useTranslation();
  const keepEditingRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const descriptionId = React.useId();

  return (
    <ModalDialog
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      initialFocusRef={keepEditingRef}
      onCancel={onKeepEditing}
      className="max-h-[calc(100%_-_3rem)] w-[calc(100%_-_2*var(--spacing-shell-gutter))] max-w-reading overflow-y-auto rounded-surface border border-border bg-surface-elevated p-4 text-ink shadow-elevated backdrop:bg-canvas/70 sm:p-6"
    >
      <h2 id={titleId} className="text-title font-bold">
        {title ?? t("navigationGuard.title")}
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
          {keepEditingLabel ?? t("navigationGuard.keepEditing")}
        </button>
        <Button variant="destructive" disabled={Boolean(pending)} onClick={onDiscardChanges}>
          {discardLabel ?? t("navigationGuard.discard")}
        </Button>
      </div>
    </ModalDialog>
  );
};
