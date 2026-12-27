import type * as React from "react";
import { AiOutlineArrowLeft } from "react-icons/ai";
import { useTranslation } from "react-i18next";
import { useFormState } from "react-hook-form";

import { CardFields, type CardFieldsProps } from "@/features/card-form";
import { submitOnShortcut, submitShortcutKeys } from "@/shared/lib/submitOnShortcut";
import { Button } from "@/shared/ui/button";

export interface CardCreatorProps extends CardFieldsProps {
  deckName: string;
  pending?: boolean;
  onCancel: () => void;
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => Promise<void>;
}

export const CardCreator: React.FC<CardCreatorProps> = ({
  deckName,
  pending = false,
  onCancel,
  onSubmit,
  ...fieldProps
}) => {
  const { t } = useTranslation();
  const formState = useFormState({ control: fieldProps.form.control });
  const isSaving = formState.isSubmitting || pending;

  return (
    <section className="mx-auto w-full max-w-reading rounded-surface border border-border bg-surface p-4 shadow-surface md:p-6">
      <header className="mb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={isSaving}
            aria-label={t("cardForm.back")}
            title={t("cardForm.back")}
            className="-ml-3 inline-flex size-touch shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors duration-fast ease-calm hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
            onClick={onCancel}
          >
            <AiOutlineArrowLeft aria-hidden="true" />
          </button>
          <h1 className="min-w-0 break-words text-title font-bold text-ink">{t("cardForm.create.title")}</h1>
        </div>
        <p className="mt-1 max-w-prose break-words text-caption leading-relaxed text-ink-muted">
          {t("cardForm.create.description", { deckName })}
        </p>
      </header>
      {/* Fixed dialogs from CardFields must not receive the sibling margins added by space-y utilities. */}
      {/* Keep the DOM callback void for no-misused-promises; RHF still awaits the validated save callback. */}
      <form
        className="flex w-full flex-col gap-3"
        onSubmit={(event) => void onSubmit(event)}
        onKeyDown={submitOnShortcut}
      >
        <fieldset className="contents" disabled={isSaving}>
          <CardFields {...fieldProps} />
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
          <Button variant="quiet" type="button" onClick={onCancel}>
            {t("cardForm.actions.cancel")}
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={isSaving}
            keyShortcuts={submitShortcutKeys}
            title={t("button.submitShortcut")}
          >
            <span>{t(isSaving ? "cardForm.actions.creating" : "cardForm.actions.create")}</span>
          </Button>
        </div>
      </form>
    </section>
  );
};
