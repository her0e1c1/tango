import type { TFunction } from "i18next";
import type * as React from "react";
import { AiOutlineArrowLeft, AiOutlineDown } from "react-icons/ai";
import { useTranslation } from "react-i18next";
import { type UseFormReturn, useFormState } from "react-hook-form";

import { submitOnShortcut, submitShortcutKeys } from "@/shared/lib/submitOnShortcut";
import { Button } from "@/shared/ui/button";

import { DeckBasicFields, type DeckFormFields } from "./DeckBasicFields";

interface CommonDeckFormProps {
  categories: readonly string[];
  form: UseFormReturn<DeckFormFields>;
  saveDisabled?: boolean;
  onCancel: () => void;
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void | Promise<void>;
}

interface DeckCreateFormProps extends CommonDeckFormProps {
  mode: "create";
}

interface DeckEditFormProps extends CommonDeckFormProps {
  mode: "edit";
  deckName: string;
  deckInfo: { id: string; createdAt: number; updatedAt: number };
  afterForm?: React.ReactNode;
}

type DeckFormProps = DeckCreateFormProps | DeckEditFormProps;

const formatDate = (timestamp: number, locale: string): string => new Date(timestamp).toLocaleDateString(locale);

interface DeckFormPresentation {
  isSaving: boolean;
  title: string;
}

const getDeckFormPresentation = (
  props: DeckFormProps,
  formIsSubmitting: boolean,
  t: TFunction
): DeckFormPresentation => ({
  isSaving: formIsSubmitting,
  title: props.mode === "create" ? t("deckForm.create.title") : props.deckName,
});

const DeckInformation = ({ deckInfo }: Pick<DeckEditFormProps, "deckInfo">) => {
  const { i18n, t } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  return (
    <details className="group rounded-control border border-border bg-canvas px-3">
      <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-3 text-caption font-medium text-ink [&::-webkit-details-marker]:hidden">
        {t("deckForm.information.title")}
        <AiOutlineDown aria-hidden="true" className="shrink-0 text-ink-muted group-open:rotate-180" />
      </summary>
      <dl className="grid gap-3 border-t border-border py-4 text-caption">
        <div className="min-w-0">
          <dt className="font-medium text-ink-muted">{t("deckForm.information.id")}</dt>
          <dd className="break-all text-ink">{deckInfo.id}</dd>
        </div>
        <div>
          <dt className="font-medium text-ink-muted">{t("deckForm.information.created")}</dt>
          <dd className="text-ink">{formatDate(deckInfo.createdAt, locale)}</dd>
        </div>
        <div>
          <dt className="font-medium text-ink-muted">{t("deckForm.information.updated")}</dt>
          <dd className="text-ink">{formatDate(deckInfo.updatedAt, locale)}</dd>
        </div>
      </dl>
    </details>
  );
};

export const DeckForm: React.FC<DeckFormProps> = (props) => {
  const { t } = useTranslation();
  const formState = useFormState({ control: props.form.control });
  const presentation = getDeckFormPresentation(props, formState.isSubmitting, t);

  return (
    <section className="mx-auto w-full max-w-reading rounded-surface border border-border bg-surface shadow-surface">
      <header className="flex items-center gap-3 rounded-t-surface border-b border-border bg-canvas px-4 py-4 md:px-6">
        <button
          type="button"
          disabled={presentation.isSaving}
          aria-label={t("deckForm.back")}
          className="flex size-touch shrink-0 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
          onClick={props.onCancel}
        >
          <AiOutlineArrowLeft aria-hidden="true" />
        </button>
        <h1 className="line-clamp-2 min-w-0 break-words text-lg font-semibold text-ink">{presentation.title}</h1>
      </header>
      <form noValidate onSubmit={(event) => void props.onSubmit(event)} onKeyDown={submitOnShortcut}>
        <fieldset className="min-w-0 space-y-7 p-5 md:p-6" disabled={presentation.isSaving}>
          <DeckBasicFields categories={props.categories} form={props.form} />
          {props.mode === "edit" ? <DeckInformation deckInfo={props.deckInfo} /> : null}
        </fieldset>
        <div className="border-t border-border p-5 md:px-6">
          <Button
            className="min-h-12 w-full"
            variant="primary"
            type="submit"
            disabled={Boolean(props.saveDisabled)}
            loading={presentation.isSaving}
            keyShortcuts={submitShortcutKeys}
            title={t("button.submitShortcut")}
          >
            {t(
              props.mode === "create"
                ? "deckForm.actions.create"
                : presentation.isSaving
                  ? "deckForm.actions.saving"
                  : "deckForm.actions.save"
            )}
          </Button>
        </div>
      </form>
      {props.mode === "edit" && props.afterForm ? (
        <div className="border-t border-border px-5 pb-5 md:px-6 md:pb-6">{props.afterForm}</div>
      ) : null}
    </section>
  );
};
