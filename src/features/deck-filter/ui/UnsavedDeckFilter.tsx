import type * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/shared/ui/button";

interface UnsavedDeckFilterProps {
  /** Saves the shown filter again. Given only while the filter is not saved. */
  onRetry: (() => void) | undefined;
  /** The control that shows the filter. */
  filterControlRef: React.RefObject<HTMLElement | null>;
}

/** Stays until the selection is saved, after the notification about the failed save has gone. */
export const UnsavedDeckFilter: React.FC<UnsavedDeckFilterProps> = ({ onRetry, filterControlRef }) => {
  const { t } = useTranslation();
  if (onRetry === undefined) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-surface border border-warning bg-surface px-4 py-2 text-caption text-ink">
      <p>{t("deckFilter.unsaved")}</p>
      <Button
        variant="quiet"
        size="sm"
        onClick={() => {
          // Saving removes the pressed button, so first move focus to a control that stays.
          filterControlRef.current?.focus();
          onRetry();
        }}
      >
        {t("deckFilter.saveAgain")}
      </Button>
    </div>
  );
};
