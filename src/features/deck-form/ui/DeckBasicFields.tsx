import type * as React from "react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { type UseFormReturn, useFormState } from "react-hook-form";

export interface DeckFormFields {
  name: string;
  category: string;
}

interface DeckBasicFieldsProps {
  categories: readonly string[];
  form: UseFormReturn<DeckFormFields>;
}

export const DeckBasicFields: React.FC<DeckBasicFieldsProps> = ({ categories, form }) => {
  const { t } = useTranslation();
  const { errors } = useFormState({ control: form.control, name: "name" });
  const nameInputId = `${useId()}-name`;
  const nameErrorId = `${nameInputId}-error`;
  const error =
    errors.name === undefined
      ? undefined
      : t(errors.name.type === "too_small" ? "validation.required.deckName" : "validation.invalid");

  return (
    <div className="space-y-7">
      <div>
        <div className="mb-2 flex items-baseline gap-2">
          <label htmlFor={nameInputId} className="text-caption font-medium text-ink">
            {t("deckForm.basic.name")}
          </label>
          <span className="text-xs text-ink-muted">{t("deckForm.basic.required")}</span>
        </div>
        <input
          {...form.register("name")}
          id={nameInputId}
          aria-required="true"
          aria-invalid={error !== undefined || undefined}
          aria-describedby={error === undefined ? undefined : nameErrorId}
          className="min-h-14 w-full min-w-0 rounded-none border-0 border-b border-control-edge bg-transparent px-0 py-3 text-2xl text-ink placeholder:text-ink-muted disabled:cursor-not-allowed disabled:text-ink-muted"
        />
        {error !== undefined && (
          <p id={nameErrorId} className="mt-2 text-caption text-danger">
            {error}
          </p>
        )}
      </div>
      <label className="grid min-h-14 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 border-b border-control-edge text-caption text-ink">
        <span className="font-medium">{t("deckForm.basic.category")}</span>
        <select
          {...form.register("category")}
          className="min-h-touch w-full min-w-0 rounded-control border-0 bg-surface py-2 text-base text-ink disabled:cursor-not-allowed disabled:text-ink-muted"
        >
          <option value="">{t("deckForm.basic.defaultFormat")}</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "math"
                ? t("deckForm.basic.mathFormat")
                : category === "raw"
                  ? t("deckForm.basic.rawFormat")
                  : category}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
};
