import type * as React from "react";
import { AiOutlineArrowLeft } from "react-icons/ai";
import { useTranslation } from "react-i18next";
import { useFormState } from "react-hook-form";

import type { CardId } from "@/entities/card";
import { CardFields, type CardFieldsProps } from "@/features/card-form";
import { submitOnShortcut, submitShortcutKeys } from "@/shared/lib/submitOnShortcut";
import { Button } from "@/shared/ui/button";

export interface CardEditorProps extends CardFieldsProps {
  cardInfo: { uniqueKey: string; id: CardId; createdAt?: number };
  pending?: boolean;
  onCancel: () => void;
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void | Promise<void>;
}

const formatDate = (timestamp: number, locale: string): string => new Date(timestamp).toLocaleDateString(locale);

export const CardEditor: React.FC<CardEditorProps> = ({
  cardInfo,
  pending = false,
  onCancel,
  onSubmit,
  ...fieldProps
}) => {
  const { isSubmitting } = useFormState({ control: fieldProps.form.control });
  const isSaving = isSubmitting || pending;
  const { i18n, t } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  return (
    <section className="mx-auto w-full max-w-reading rounded-surface border border-border bg-surface p-4 shadow-surface md:p-6">
      <header className="mb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={isSaving}
            aria-label={t("cardForm.back")}
            title={t("cardForm.back")}
            className="-ml-3 inline-flex size-touch shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors duration-fast ease-calm hover:bg-surface-muted"
            onClick={onCancel}
          >
            <AiOutlineArrowLeft aria-hidden="true" />
          </button>
          <h1 className="min-w-0 break-words text-title font-bold text-ink">{t("cardForm.edit.title")}</h1>
        </div>
      </header>
      {/* The fieldset has display: contents, so space-y margins would skip its children; flex gap reaches them. */}
      <form
        className="flex w-full flex-col gap-3"
        onSubmit={(event) => void onSubmit(event)}
        onKeyDown={submitOnShortcut}
      >
        <fieldset className="contents" disabled={isSaving}>
          <CardFields {...fieldProps} />
          <details className="border-t border-border text-caption">
            <summary className="flex min-h-touch cursor-pointer items-center font-semibold text-ink">
              {t("cardForm.information.title")}
            </summary>
            <dl className="mt-4 grid gap-3 text-caption">
              <div className="min-w-0">
                <dt className="font-medium text-ink-muted">{t("cardForm.information.uniqueKey")}</dt>
                <dd className="break-all text-ink">{cardInfo.uniqueKey}</dd>
              </div>
              <div className="min-w-0">
                <dt className="font-medium text-ink-muted">{t("cardForm.information.id")}</dt>
                <dd className="break-all text-ink">{cardInfo.id}</dd>
              </div>
              {cardInfo.createdAt !== undefined && (
                <div>
                  <dt className="font-medium text-ink-muted">{t("cardForm.information.created")}</dt>
                  <dd className="text-ink">{formatDate(cardInfo.createdAt, locale)}</dd>
                </div>
              )}
            </dl>
          </details>
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
          <Button variant="quiet" type="button" disabled={isSaving} onClick={onCancel}>
            {t("cardForm.actions.cancel")}
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={isSaving}
            keyShortcuts={submitShortcutKeys}
            title={t("button.submitShortcut")}
          >
            <span>{t(isSaving ? "cardForm.actions.saving" : "cardForm.actions.save")}</span>
          </Button>
        </div>
      </form>
    </section>
  );
};
