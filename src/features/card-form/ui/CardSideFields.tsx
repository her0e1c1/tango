import * as React from "react";
import cx from "classnames";
import { useTranslation } from "react-i18next";
import { type FieldError, type UseFormReturn, useController, useFormState } from "react-hook-form";
import { AiOutlineExpandAlt } from "react-icons/ai";

import type { CardContentInput } from "@/entities/card";
import { Textarea } from "@/shared/ui/forms";

import { CardFieldsDialog } from "./CardFieldsDialog";

type CardSide = "frontText" | "backText";

// Preview disclosure never replaces either textarea, preserving its native editing history.
const BackPreview = ({ children }: { children: React.ReactNode }) => {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  return (
    <div className="min-w-0 shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        className="min-h-touch rounded-control px-3 text-caption font-semibold text-accent-primary hover:bg-surface-muted"
        onClick={() => setOpen(!open)}
      >
        {t(open ? "cardForm.preview.hide" : "cardForm.preview.show")}
      </button>
      <section
        id={id}
        hidden={!open}
        tabIndex={open ? 0 : -1}
        aria-label={t("cardForm.preview.title")}
        className="max-h-[45dvh] overflow-auto rounded-control border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        {open ? children : null}
      </section>
    </div>
  );
};

const CardSideError = ({ error, side, id }: { error: FieldError | undefined; side: CardSide; id: string }) => {
  const { t } = useTranslation();
  if (error === undefined) return null;
  return (
    <p id={id} role="alert" className="shrink-0 text-caption font-medium text-danger">
      {t(error.type === "custom" ? `validation.required.${side}` : "validation.invalid")}
    </p>
  );
};

interface CardSideFieldsProps {
  preview: React.ReactNode;
  form: UseFormReturn<CardContentInput>;
}

export const CardSideFields = ({ preview, form }: CardSideFieldsProps) => {
  const { t } = useTranslation();
  const formState = useFormState({ control: form.control });
  const { field: frontField } = useController({ name: "frontText", control: form.control });
  const { field: backField } = useController({ name: "backText", control: form.control });
  const [activeSide, setActiveSide] = React.useState<CardSide>("frontText");
  const [expanded, setExpanded] = React.useState(false);
  const [validation, setValidation] = React.useState<{ count: number; side: CardSide | null }>({
    count: formState.submitCount,
    side: null,
  });
  const id = React.useId();
  const frontTabRef = React.useRef<HTMLButtonElement>(null);
  const backTabRef = React.useRef<HTMLButtonElement>(null);

  const invalidSide = (["frontText", "backText"] as const).find((side) => formState.errors[side]) ?? null;

  // A failed submission must reveal its first invalid side before React Hook Form can focus that input.
  if (validation.count !== formState.submitCount) {
    setValidation({ count: formState.submitCount, side: invalidSide });
    if (invalidSide) setActiveSide(invalidSide);
  }
  React.useEffect(() => {
    if (validation.side) form.setFocus(validation.side);
  }, [form, validation]);

  const sides = [
    {
      name: "frontText",
      title: t("cardForm.front.title"),
      label: t("cardForm.front.label"),
      field: frontField,
    },
    {
      name: "backText",
      title: t("cardForm.backSide.title"),
      label: t("cardForm.backSide.label"),
      field: backField,
    },
  ] as const;
  const active = activeSide === "frontText" ? sides[0] : sides[1];
  const activeError = formState.errors[activeSide];
  const expandedErrorId = `${id}-expanded-error`;

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    let nextSide: CardSide;
    if (event.key === "Home") nextSide = "frontText";
    else if (event.key === "End") nextSide = "backText";
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      nextSide = activeSide === "frontText" ? "backText" : "frontText";
    } else return;
    event.preventDefault();
    setActiveSide(nextSide);
    (nextSide === "frontText" ? frontTabRef : backTabRef).current?.focus();
  };

  return (
    <>
      <section className="min-w-0 space-y-3" aria-label={t("cardForm.content")}>
        <div
          role="tablist"
          aria-label={t("cardForm.content")}
          className="flex gap-1 rounded-control bg-surface-muted p-1"
        >
          {sides.map((side) => (
            <button
              key={side.name}
              ref={side.name === "frontText" ? frontTabRef : backTabRef}
              type="button"
              role="tab"
              id={`${id}-${side.name}-tab`}
              aria-controls={`${id}-${side.name}-panel`}
              aria-selected={activeSide === side.name}
              aria-describedby={formState.errors[side.name] ? `${id}-${side.name}-error` : undefined}
              tabIndex={activeSide === side.name ? 0 : -1}
              onClick={() => setActiveSide(side.name)}
              onKeyDown={handleTabKeyDown}
              className={cx(
                "min-h-touch min-w-0 flex-1 rounded-control border px-3 py-2 text-body font-semibold",
                activeSide === side.name
                  ? "border-accent-primary bg-surface text-accent-primary shadow-surface"
                  : "border-transparent text-ink-muted hover:bg-surface"
              )}
            >
              {side.title}
              {formState.errors[side.name] != null && (
                <span aria-hidden="true" className="ml-2 text-danger">
                  ●
                </span>
              )}
            </button>
          ))}
        </div>
        {sides.map((side) => {
          const inputId = `${id}-${side.name}`;
          const errorId = `${inputId}-error`;
          const error = formState.errors[side.name];
          return (
            <div
              key={side.name}
              role="tabpanel"
              id={`${inputId}-panel`}
              aria-labelledby={`${inputId}-tab`}
              hidden={activeSide !== side.name}
              className="space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <label htmlFor={inputId} className="text-caption font-medium text-ink-muted">
                  {side.label}
                </label>
                <button
                  type="button"
                  aria-label={t("cardForm.expandSide", { side: side.title })}
                  onClick={() => setExpanded(true)}
                  className="inline-flex min-h-touch items-center gap-2 rounded-control px-3 text-caption font-semibold text-accent-primary hover:bg-surface-muted"
                >
                  <AiOutlineExpandAlt aria-hidden="true" />
                  {t("cardForm.expand")}
                </button>
              </div>
              <Textarea
                {...side.field}
                id={inputId}
                rows={12}
                className="min-h-[min(45dvh,24rem)] text-lg leading-relaxed"
                aria-invalid={error != null || undefined}
                aria-describedby={error ? errorId : undefined}
              />
              {side.name === "backText" && <BackPreview>{preview}</BackPreview>}
              <CardSideError error={error} side={side.name} id={errorId} />
            </div>
          );
        })}
      </section>
      {expanded ? (
        <CardFieldsDialog title={active.label} expanded onClose={() => setExpanded(false)}>
          <div className="flex h-full min-h-0 flex-col gap-2">
            {/* Keep the registered focus target in its tab while both editors share the same form value. */}
            <Textarea
              value={active.field.value}
              onChange={active.field.onChange}
              onBlur={active.field.onBlur}
              aria-label={active.label}
              aria-invalid={activeError != null || undefined}
              aria-describedby={activeError ? expandedErrorId : undefined}
              className="min-h-48 flex-1 resize-none text-xl leading-relaxed"
            />
            {activeSide === "backText" && <BackPreview>{preview}</BackPreview>}
            <CardSideError error={activeError} side={activeSide} id={expandedErrorId} />
          </div>
        </CardFieldsDialog>
      ) : null}
    </>
  );
};
