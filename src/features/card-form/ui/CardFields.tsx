import * as React from "react";
import cx from "classnames";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { type FieldError, type UseFormReturn, useController, useFormState } from "react-hook-form";
import { AiOutlineExpandAlt, AiOutlineRight } from "react-icons/ai";

import type { CardContentInput } from "@/entities/card";
import { Input, Tag, Textarea } from "@/shared/ui/forms";
import { ModalDialog } from "@/shared/ui/modal-dialog";

export interface CardFieldsProps {
  availableTags: readonly string[];
  tagRowIds: readonly string[];
  tagOptions: readonly string[];
  /** Tag that sets the display format instead of the Deck. Empty when no tag does. */
  formatTag: string;
  onAddTag: () => void;
  onRenameTag: (index: number, name: string, trim?: boolean) => void;
  onRemoveTag: (index: number) => void;
  onSelectTag: (tag: string, selected: boolean) => void;
  preview: React.ReactNode;
  /** Side whose tab is open first. Defaults to the front. */
  initialSide?: CardSide;
  form: UseFormReturn<CardContentInput>;
}

type CardSide = "frontText" | "backText";

interface CardFieldsDialogProps {
  title: string;
  expanded?: boolean;
  closeLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
}

const CardFieldsDialog = ({ title, expanded = false, closeLabel, onClose, children }: CardFieldsDialogProps) => {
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

// The browser would add a history entry without the router's state, and the next Back would then bypass or break the
// unsaved-changes confirmation. Moving the focus reveals the target without changing the address.
const followFragmentLink = (event: MouseEvent) => {
  const preview = event.currentTarget as HTMLElement;
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  event.preventDefault();
  const target = preview.querySelector<HTMLElement>(`[id="${link.hash.slice(1)}"]`);
  // A footnote is not focusable by itself, unlike the reference that its backlink leads to.
  if (target?.tagName === "LI") target.tabIndex = -1;
  target?.focus();
};

// Preview disclosure never replaces either textarea, preserving its native editing history.
const BackPreview = ({ children }: { children: React.ReactNode }) => {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  const previewRef = React.useRef<HTMLElement>(null);

  // Every edit can render new formulas, code, and tables. The dialog's Tab cycle skips one that only the browser makes
  // focusable.
  React.useLayoutEffect(() => {
    const scrollers = previewRef.current?.querySelectorAll<HTMLElement>("pre:has(code), table, .katex-display") ?? [];
    for (const scroller of scrollers) scroller.tabIndex = 0;
  });

  // The box only catches the clicks of the links that the card's text renders in it, so it is no control itself.
  React.useEffect(() => {
    const preview = previewRef.current;
    preview?.addEventListener("click", followFragmentLink);
    return () => preview?.removeEventListener("click", followFragmentLink);
  }, []);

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
        ref={previewRef}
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
  initialSide: CardSide;
  form: UseFormReturn<CardContentInput>;
}

const CardSideFields = ({ preview, initialSide, form }: CardSideFieldsProps) => {
  const { t } = useTranslation();
  const formState = useFormState({ control: form.control });
  const { field: frontField } = useController({ name: "frontText", control: form.control });
  const { field: backField } = useController({ name: "backText", control: form.control });
  const [activeSide, setActiveSide] = React.useState<CardSide>(initialSide);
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
      {expanded ? (
        <CardFieldsDialog title={active.label} expanded onClose={() => setExpanded(false)}>
          <div className="flex h-full min-h-0 flex-col gap-2">
            {/* Keep the registered focus target in its tab while both editors share the same form value. */}
            <Textarea
              value={active.field.value}
              onChange={active.field.onChange}
              onBlur={active.field.onBlur}
              aria-label={active.label}
              aria-required="true"
              aria-invalid={activeError != null || undefined}
              aria-describedby={activeError ? expandedErrorId : undefined}
              className="min-h-48 flex-1 resize-none text-xl leading-relaxed"
            />
            {activeSide === "backText" && <BackPreview>{preview}</BackPreview>}
            <CardSideError error={activeError} side={activeSide} id={expandedErrorId} />
          </div>
        </CardFieldsDialog>
      ) : null}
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
              {/* Both tabs stay visible, so this also tells that the side whose field is closed is required. */}
              {formState.errors[side.name] == null ? (
                <span aria-hidden="true" className="ml-2 text-xs font-normal text-ink-muted">
                  {t("deckForm.basic.required")}
                </span>
              ) : (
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
                rows={9}
                className="block text-lg leading-relaxed"
                aria-required="true"
                aria-invalid={error != null || undefined}
                aria-describedby={error ? errorId : undefined}
              />
              {side.name === "backText" && <BackPreview>{preview}</BackPreview>}
              <CardSideError error={error} side={side.name} id={errorId} />
            </div>
          );
        })}
      </section>
    </>
  );
};

type CardTagFieldsProps = Omit<CardFieldsProps, "preview" | "initialSide">;

const CardTagFields = ({
  availableTags,
  tagRowIds,
  tagOptions,
  formatTag,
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
  const lastTagInput = React.useRef<HTMLInputElement>(null);
  const focusedTagValue = React.useRef("");
  const pendingTagEdit = React.useRef<{ index: number; name: string } | null>(null);
  const tags = tagsField.value;
  const tagsSummaryId = `${id}-tags-summary`;

  const finishTagEdit = () => {
    const edit = pendingTagEdit.current;
    pendingTagEdit.current = null;
    if (edit !== null) onRenameTag(edit.index, edit.name, true);
  };

  const leaveTagInput = () => {
    // Finish the focused edit before its row list changes or unmounts, even when a click did not blur it first.
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    finishTagEdit();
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
      {formatTag !== "" && (
        <p className="text-caption text-ink-muted">{t("cardForm.tags.format", { tag: formatTag })}</p>
      )}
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
            leaveTagInput();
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
                        ref={index === tags.length - 1 ? lastTagInput : undefined}
                        id={rowId}
                        // Tag names are case-sensitive identifiers such as math, so keyboards must not rewrite them.
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={tag}
                        onChange={(event) => onRenameTag(index, event.target.value)}
                        onFocus={(event) => {
                          focusedTagValue.current = event.target.value;
                        }}
                        onBlur={(event) => {
                          // Preserve untouched saved values and allow internal spaces while typing or composing.
                          // An added row left empty counts as edited so that its missing name is reported.
                          if (event.target.value !== focusedTagValue.current || event.target.value === "") {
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
                        // Input renders no type attribute, so exclude the candidate checkboxes instead of matching text inputs.
                        const inputs = container?.querySelectorAll<HTMLInputElement>('input:not([type="checkbox"])');
                        const next = inputs?.[index + 1] ?? inputs?.[index - 1];
                        if (next) next.focus();
                        else container?.querySelector<HTMLButtonElement>("[data-add-tag]")?.focus();
                        onRemoveTag(index);
                      }}
                    >
                      {t("cardForm.tags.removeAction")}
                    </button>
                  </div>
                  {/* Pressing a button blurs an empty row and reports it, so reserve the line to keep that button in place. */}
                  {(error !== undefined || tag === "") && (
                    <div className="min-h-[1lh] text-caption text-danger">
                      {error !== undefined && (
                        <p id={`${rowId}-error`} role="alert">
                          {t(error.message === "duplicate" ? "cardForm.tags.duplicate" : "cardForm.tags.required")}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              data-add-tag
              className="min-h-touch rounded-control px-3 text-accent-primary hover:bg-surface-muted"
              onClick={() => {
                leaveTagInput();
                // Focus within the click because mobile browsers open the keyboard only during a user action.
                flushSync(onAddTag);
                lastTagInput.current?.focus();
              }}
            >
              {t("cardForm.tags.add")}
            </button>
          </div>
          <fieldset
            className="flex flex-wrap gap-2"
            aria-label={t("cardForm.tags.title")}
            onKeyDown={(event) => {
              // Enter in a checkbox would submit the Card behind this dialog; only Space changes the selection.
              if (event.key === "Enter") event.preventDefault();
            }}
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
                checked={tags.includes(tag)}
                onChange={(event) => {
                  const input = event.target;
                  const dialog = input.closest("dialog");
                  const selected = input.checked;
                  const edit = pendingTagEdit.current;
                  flushSync(() => {
                    if (!selected && edit?.name === tag) {
                      // Cancel only the edited row before trim can merge its name with a saved tag.
                      pendingTagEdit.current = null;
                      onRemoveTag(edit.index);
                    } else {
                      finishTagEdit();
                      onSelectTag(edit?.name === tag ? tag.trim() : tag, selected);
                    }
                  });
                  // A draft tag is a candidate only while it is selected, so deselecting it removes this focused checkbox.
                  if (!input.isConnected) dialog?.querySelector<HTMLButtonElement>("[data-add-tag]")?.focus();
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

export const CardFields = ({ preview, initialSide = "frontText", ...tagFieldProps }: CardFieldsProps) => (
  <>
    <CardSideFields preview={preview} initialSide={initialSide} form={tagFieldProps.form} />
    <CardTagFields {...tagFieldProps} />
  </>
);
