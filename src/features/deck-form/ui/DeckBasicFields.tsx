import type * as React from "react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { type UseFormReturn, useFormState } from "react-hook-form";
import { Input, Select } from "@/shared/ui/forms";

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
  const categoryInputId = `${useId()}-category`;
  const error =
    errors.name === undefined
      ? undefined
      : t(errors.name.type === "too_small" ? "validation.required.deckName" : "validation.invalid");

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-2 flex items-baseline gap-2">
          <label htmlFor={nameInputId} className="text-caption font-medium text-ink">
            {t("deckForm.basic.name")}
          </label>
          <span className="text-xs text-ink-muted">{t("deckForm.basic.required")}</span>
        </div>
        <Input
          {...form.register("name")}
          id={nameInputId}
          aria-required="true"
          aria-invalid={error !== undefined || undefined}
          aria-describedby={error === undefined ? undefined : nameErrorId}
          className="min-h-14 text-lg font-medium"
        />
        {error !== undefined && (
          <p id={nameErrorId} role="alert" className="mt-2 text-caption text-danger">
            {error}
          </p>
        )}
      </div>
      <label htmlFor={categoryInputId} className="block space-y-2 text-caption text-ink">
        <span className="font-medium">{t("deckForm.basic.category")}</span>
        <Select
          id={categoryInputId}
          {...form.register("category")}
          options={[
            { value: "", label: t("deckForm.basic.defaultFormat") },
            ...categories.map((category) => ({
              value: category,
              label:
                category === "math"
                  ? t("deckForm.basic.mathFormat")
                  : category === "raw"
                    ? t("deckForm.basic.rawFormat")
                    : category,
            })),
          ]}
        />
      </label>
    </div>
  );
};
