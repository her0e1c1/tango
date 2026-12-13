import * as React from "react";
import cx from "classnames";
import { useTranslation } from "react-i18next";

import { ModalDialog } from "@/shared/ui/modal-dialog";

interface CardFieldsDialogProps {
  title: string;
  expanded?: boolean;
  closeLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const CardFieldsDialog = ({ title, expanded = false, closeLabel, onClose, children }: CardFieldsDialogProps) => {
  const { t } = useTranslation();
  const titleId = React.useId();
  const closeRef = React.useRef<HTMLButtonElement>(null);

  return (
    <ModalDialog
      aria-labelledby={titleId}
      initialFocusRef={closeRef}
      onCancel={(event) => {
        event.stopPropagation();
        onClose();
      }}
      className={cx(
        "mx-auto mt-auto mb-0 w-full max-w-reading flex-col border border-border bg-surface-elevated p-0 text-ink shadow-elevated backdrop:bg-canvas/70 open:flex sm:m-auto sm:w-[calc(100%_-_3rem)] sm:rounded-surface",
        expanded ? "h-dvh max-h-none sm:h-[85dvh]" : "max-h-[85dvh] rounded-t-surface"
      )}
    >
      {/* The page uses viewport-fit=cover, so edge-aligned dialogs must clear device cutouts and the home indicator. */}
      <header
        className={cx(
          "flex shrink-0 items-center justify-between gap-4 border-b border-border pb-3 pl-[calc(1rem+env(safe-area-inset-left))] pr-[calc(1rem+env(safe-area-inset-right))]",
          expanded ? "pt-[calc(0.75rem+env(safe-area-inset-top))] sm:pt-3" : "pt-3"
        )}
      >
        <h2 id={titleId} className="min-w-0 break-words text-body font-semibold">
          {title}
        </h2>
        <button
          ref={closeRef}
          type="button"
          className="min-h-touch shrink-0 rounded-control px-4 font-semibold text-accent-primary hover:bg-surface-muted"
          onClick={onClose}
        >
          {closeLabel ?? t("cardForm.done")}
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[calc(1rem+env(safe-area-inset-left))] pr-[calc(1rem+env(safe-area-inset-right))]">
        {children}
      </div>
    </ModalDialog>
  );
};
