import * as React from "react";
import { useTranslation } from "react-i18next";
import { type UseFormReturn, useController, useFormState } from "react-hook-form";
import { AiOutlineRight } from "react-icons/ai";

import type { CardContentInput } from "@/entities/card";
import { Input, Tag } from "@/shared/ui/forms";

import { CardFieldsDialog } from "./CardFieldsDialog";

export interface CardTagFieldsProps {
  availableTags: readonly string[];
  tagRowIds: readonly string[];
  tagOptions: readonly string[];
  onAddTag: () => void;
  onRenameTag: (index: number, name: string, trim?: boolean) => void;
  onRemoveTag: (index: number) => void;
  onSelectTag: (tag: string, selected: boolean) => void;
  form: UseFormReturn<CardContentInput>;
}

export const CardTagFields = ({
  availableTags,
  tagRowIds,
  tagOptions,
  onAddTag,
  onRenameTag,
  onRemoveTag,
  onSelectTag,
  form,
}: CardTagFieldsProps) => {
  const { t } = useTranslation();
  const formState = useFormState({ control: form.control });
  const { field: tagsField } = useController({ name: "tags", control: form.control });
  const [openTagOptions, setOpenTagOptions] = React.useState<readonly string[] | null>(null);
  const id = React.useId();
  const focusedTagValue = React.useRef("");
  const pendingTagEdit = React.useRef<{ index: number; name: string } | null>(null);
  const tags = tagsField.value;
  const tagsSummaryId = `${id}-tags-summary`;

  const finishTagEdit = () => {
    const edit = pendingTagEdit.current;
    pendingTagEdit.current = null;
    if (edit !== null) onRenameTag(edit.index, edit.name, true);
  };

  const handleTagBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    // Renaming a candidate during focus transfer would remove the target before its click completes.
    if (!(event.relatedTarget instanceof HTMLInputElement && event.relatedTarget.type === "checkbox")) {
      finishTagEdit();
    }
    tagsField.onBlur();
  };

  return (
    <>
      <button
        type="button"
        aria-label={t("cardForm.tags.edit")}
        aria-describedby={tagsSummaryId}
        aria-haspopup="dialog"
        aria-expanded={openTagOptions !== null}
        onClick={() => {
          // Keep imported tags in the open list even after deselection so they can be selected again.
          setOpenTagOptions(tagOptions);
        }}
        className="flex min-h-14 w-full min-w-0 items-center gap-2 rounded-control border border-control-edge bg-surface px-3 py-2 text-left hover:border-ink-muted hover:bg-surface-muted"
      >
        <span className="shrink-0 text-caption text-ink-muted">{t("cardForm.tags.title")}</span>
        <span className="flex min-w-0 flex-1 items-center gap-1">
          {tags.length === 0 && (
            <span className="truncate text-caption text-ink-muted">{t("cardForm.tags.empty")}</span>
          )}
          {tags.slice(0, 2).map((tag, index) => (
            <span
              key={tagRowIds[index]}
              className="max-w-28 truncate rounded bg-accent-primary/10 px-2 py-1 text-xs text-accent-primary"
            >
              {tag}
            </span>
          ))}
          {tags.length > 2 && <span className="shrink-0 text-caption text-ink-muted">+{tags.length - 2}</span>}
        </span>
        <AiOutlineRight className="shrink-0 text-accent-primary" aria-hidden="true" />
        <span id={tagsSummaryId} className="sr-only">
          {tags.length === 0 ? t("cardForm.tags.empty") : tags.join(", ")}
        </span>
      </button>
      {formState.errors.tags !== undefined && openTagOptions === null && (
        <p role="alert" className="text-caption text-danger">
          {t("cardForm.tags.invalid")}
        </p>
      )}
      {openTagOptions !== null && (
        <CardFieldsDialog
          title={t("cardForm.tags.select")}
          closeLabel={t("cardForm.tags.close")}
          onClose={() => {
            // Escape must finish the focused edit before unmounting its input.
            if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
            finishTagEdit();
            setOpenTagOptions(null);
          }}
        >
          <div className="mb-4 space-y-3">
            {tags.map((tag, index) => {
              const error = formState.errors.tags?.[index];
              const rowId = `${id}-tag-${index.toString()}`;
              return (
                <div key={tagRowIds[index]} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <label className="min-w-0 flex-1 text-caption" htmlFor={rowId}>
                      {t("cardForm.tags.name", { count: index + 1 })}
                      <Input
                        id={rowId}
                        value={tag}
                        onChange={(event) => onRenameTag(index, event.target.value)}
                        onFocus={(event) => {
                          focusedTagValue.current = event.target.value;
                        }}
                        onBlur={(event) => {
                          // Preserve untouched saved values and allow internal spaces while typing or composing.
                          if (event.target.value !== focusedTagValue.current) {
                            pendingTagEdit.current = { index, name: event.target.value };
                          }
                          handleTagBlur(event);
                        }}
                        onKeyDown={(event) => {
                          // Enter edits the draft; only the Card's submit button saves it.
                          if (event.key === "Enter") event.preventDefault();
                        }}
                        aria-invalid={error !== undefined || undefined}
                        aria-describedby={error ? `${rowId}-error` : undefined}
                      />
                    </label>
                    <button
                      type="button"
                      className="min-h-touch shrink-0 rounded-control px-3 text-danger hover:bg-surface-muted"
                      aria-label={t("cardForm.tags.remove", { count: index + 1 })}
                      onClick={(event) => {
                        const container = event.currentTarget.closest("dialog");
                        const inputs = container?.querySelectorAll<HTMLInputElement>('input[type="text"]');
                        const next = inputs?.[index + 1] ?? inputs?.[index - 1];
                        if (next) next.focus();
                        else container?.querySelector<HTMLButtonElement>("[data-add-tag]")?.focus();
                        onRemoveTag(index);
                      }}
                    >
                      {t("cardForm.tags.removeAction")}
                    </button>
                  </div>
                  {error !== undefined && (
                    <p id={`${rowId}-error`} role="alert" className="text-caption text-danger">
                      {t(error.message === "duplicate" ? "cardForm.tags.duplicate" : "cardForm.tags.required")}
                    </p>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              data-add-tag
              className="min-h-touch rounded-control px-3 text-accent-primary hover:bg-surface-muted"
              onClick={onAddTag}
            >
              {t("cardForm.tags.add")}
            </button>
          </div>
          <fieldset
            className="flex flex-wrap gap-2"
            aria-label={t("cardForm.tags.title")}
            onPointerDownCapture={(event) => {
              if (event.button !== 0 || !(event.target instanceof HTMLElement)) return;
              const input = event.target.closest("label")?.querySelector<HTMLInputElement>('input[type="checkbox"]');
              if (!input) return;
              // A label's mouse-down otherwise blurs to the body before forwarding its checkbox click.
              event.preventDefault();
              input.focus();
            }}
          >
            {[...new Set([...openTagOptions, ...availableTags, ...tagOptions])].map((tag) => (
              <Tag
                key={tag}
                label={tag}
                value={tag}
                wrap
                checked={tags.includes(tag)}
                onChange={(event) => {
                  const selected = event.target.checked;
                  const edit = pendingTagEdit.current;
                  if (!selected && edit?.name === tag) {
                    // Cancel only the edited row before trim can merge its name with a saved tag.
                    pendingTagEdit.current = null;
                    onRemoveTag(edit.index);
                  } else {
                    finishTagEdit();
                    onSelectTag(edit?.name === tag ? tag.trim() : tag, selected);
                  }
                }}
                onBlur={handleTagBlur}
              />
            ))}
          </fieldset>
        </CardFieldsDialog>
      )}
    </>
  );
};
