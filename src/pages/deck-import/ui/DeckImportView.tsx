import type { CsvDiagnostic } from "../lib/cardCsv";
import { importFailureKey } from "../lib/importFailure";
import { formatCsvDiagnostic } from "./formatCsvDiagnostic";
import * as React from "react";
import { AiOutlineCheckCircle, AiOutlineCloudDownload, AiOutlineFileText } from "react-icons/ai";
import { useTranslation } from "react-i18next";

import { Button } from "@/shared/ui/button";
import { Code, MathContent } from "@/shared/ui/content";
import { Upload } from "@/shared/ui/forms";
import type { DeckImportExampleId } from "../lib/examples";

interface PreviewCard {
  frontText: string;
  backText: string;
  tags: readonly string[];
  uniqueKey: string;
  contentCategory?: string;
}
interface DeckImportPreview {
  fileName: string;
  analysis: {
    rows: readonly { rowNumber: number; card: PreviewCard }[];
    skippedRows: readonly unknown[];
    issues: readonly { rowNumber?: number; diagnostic: CsvDiagnostic; context?: string }[];
    invalidCount: number;
  };
}

export interface DeckImportViewProps {
  onChange?: (file: File) => void;
  onChooseAgain?: () => void;
  onSelectExample?: (id: DeckImportExampleId) => void;
  onDownloadExample?: (id: DeckImportExampleId) => void;
  onImport?: (event: React.SubmitEvent<HTMLFormElement>) => void | Promise<void>;
  /** Deck settings shown with an importable preview; the import form submits them. */
  deckSettings?: React.ReactNode;
  examples: readonly { id: DeckImportExampleId; fileName: string; cards: readonly PreviewCard[]; csv: string }[];
  dark?: boolean;
  validating?: boolean;
  pending?: boolean;
  preview?: DeckImportPreview | undefined;
  previewError?: unknown;
}

const panelClass = "min-w-0 space-y-4 rounded-surface border border-border bg-surface p-4 shadow-surface sm:p-6";
const summaryClass =
  "min-h-touch cursor-pointer select-none content-center rounded-control text-caption text-accent-primary";

const PreviewError = ({ error }: { error: unknown }) => {
  const { t } = useTranslation();
  if (error == null) return null;
  return (
    <section role="alert" className="rounded-surface border border-danger bg-surface-muted p-4 text-ink">
      <h2 className="font-semibold">{t("deckImport.errors.previewTitle")}</h2>
      <p className="mt-1 select-text break-words text-caption text-ink-muted">
        {t(importFailureKey(error) ?? "deckImport.errors.previewFailure")}
      </p>
      <p className="mt-2 text-caption text-ink-muted">{t("deckImport.errors.retry")}</p>
    </section>
  );
};

const CardContent = ({
  text,
  category = "",
  dark,
  front = false,
}: {
  text: string;
  category?: string | undefined;
  dark: boolean;
  front?: boolean;
}) => {
  if (category === "math") return <MathContent text={text} />;
  if (!front && category) return <Code text={text} category={category} dark={dark} />;
  return <p className="whitespace-pre-wrap break-words">{text}</p>;
};

const CardExamples = ({ cards, dark, limit = 3 }: { cards: readonly PreviewCard[]; dark: boolean; limit?: number }) => {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <ul className="divide-y divide-border border-y border-border">
        {cards.slice(0, limit).map((card) => (
          <li key={card.uniqueKey} className="grid min-w-0 gap-3 py-4 sm:grid-cols-[1fr_1.5fr] sm:gap-5">
            <div className="min-w-0">
              <p className="mb-1 text-caption text-ink-muted">{t("deckImport.preview.table.front")}</p>
              <CardContent text={card.frontText} category={card.contentCategory} dark={dark} front />
              {card.tags.length > 0 && (
                <p className="mt-2 break-words text-caption text-ink-muted">{card.tags.join(", ")}</p>
              )}
              <p className="mt-2 break-all text-caption text-ink-muted">
                {t("deckImport.preview.uniqueKey", { uniqueKey: card.uniqueKey })}
              </p>
            </div>
            <div className="min-w-0 rounded-control bg-canvas p-3">
              <p className="mb-1 text-caption text-ink-muted">{t("deckImport.preview.table.back")}</p>
              {card.backText.length > 300 ? (
                <details>
                  <summary className={summaryClass}>{t("deckImport.preview.showAnswer")}</summary>
                  <CardContent text={card.backText} category={card.contentCategory} dark={dark} />
                </details>
              ) : (
                <CardContent text={card.backText} category={card.contentCategory} dark={dark} />
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-caption text-ink-muted">
        {t("deckImport.sample.shown", { count: cards.length, shown: Math.min(cards.length, limit) })}
      </p>
    </div>
  );
};

const ImportPreview = ({
  headingRef,
  preview,
  busy,
  pending,
  dark,
  deckSettings,
}: {
  headingRef: React.Ref<HTMLHeadingElement>;
  preview: DeckImportPreview;
  busy: boolean;
  pending: boolean;
  dark: boolean;
  deckSettings: React.ReactNode;
}) => {
  const { t } = useTranslation();
  const { analysis } = preview;
  const importable = analysis.rows.length > 0 && analysis.invalidCount === 0;
  return (
    <section aria-labelledby="import-preview-heading" className={panelClass}>
      {/* Keyboard focus scrolls these controls clear of the pinned confirmation. */}
      <div className="space-y-4 **:scroll-mb-[calc(6rem+env(safe-area-inset-bottom))]">
        <h2
          ref={headingRef}
          id="import-preview-heading"
          tabIndex={-1}
          className="flex w-fit items-center gap-3 rounded-control text-lg font-semibold"
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-control bg-accent-primary/10 text-caption font-semibold text-accent-primary"
          >
            2
          </span>
          {t("deckImport.preview.title")}
        </h2>
        {importable && deckSettings !== undefined && (
          <fieldset disabled={busy} className="min-w-0">
            {deckSettings}
          </fieldset>
        )}
        {importable ? (
          <p className="flex items-center gap-2 font-semibold">
            <AiOutlineCheckCircle aria-hidden="true" className="shrink-0 text-success" />
            {t("deckImport.preview.ready", { count: analysis.rows.length })}
          </p>
        ) : null}
        <ul
          aria-label={t("deckImport.preview.validation")}
          className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted"
        >
          <li>{t("deckImport.preview.valid", { count: analysis.rows.length })}</li>
          {analysis.skippedRows.length > 0 && (
            <li>{t("deckImport.preview.skipped", { count: analysis.skippedRows.length })}</li>
          )}
          {analysis.invalidCount > 0 && <li>{t("deckImport.preview.invalid", { count: analysis.invalidCount })}</li>}
        </ul>
        {analysis.issues.length > 0 && (
          <div role="alert" className="rounded-control border border-danger bg-surface-muted p-3 text-caption">
            <h3 className="font-semibold">{t("deckImport.preview.issuesTitle")}</h3>
            <ul className="mt-2 select-text space-y-2">
              {analysis.issues.map((issue) => (
                <li key={JSON.stringify([issue.rowNumber, issue.diagnostic])}>
                  <strong>
                    {issue.rowNumber == null
                      ? t("deckImport.preview.file")
                      : t("deckImport.preview.row", { rowNumber: issue.rowNumber })}
                    :
                  </strong>{" "}
                  {formatCsvDiagnostic(issue.diagnostic, t)}
                  {issue.context != null && (
                    <code className="mt-1 block break-words whitespace-pre-wrap text-ink-muted">{issue.context}</code>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3">{t("deckImport.preview.correctedFile")}</p>
          </div>
        )}
        {analysis.rows.length > 0 && (
          <div className="select-text">
            <CardExamples cards={analysis.rows.map((row) => row.card)} dark={dark} limit={10} />
          </div>
        )}
        <p className="text-caption text-ink-muted">{t("deckImport.preview.newDeck")}</p>
      </div>
      {/* The review can be several screens long, so the confirmation stays at the bottom of the screen. Short screens
          have no room for that and keep it at the end of the review. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex justify-end border-t border-border bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] short-screen:static sm:-mx-6 sm:px-6">
        <Button
          variant="primary"
          type="submit"
          className="w-full sm:w-auto"
          disabled={!importable || busy}
          loading={pending}
        >
          {t("deckImport.preview.import", { count: analysis.rows.length })}
        </Button>
      </div>
    </section>
  );
};

const ImportFileSelection = ({
  headingRef,
  ...props
}: Pick<DeckImportViewProps, "preview" | "validating" | "pending" | "onChooseAgain" | "onChange"> & {
  headingRef: React.Ref<HTMLHeadingElement>;
  busy: boolean;
}) => {
  const { t } = useTranslation();
  const { busy } = props;
  return (
    <section className={panelClass}>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="flex w-fit items-center gap-3 rounded-control text-lg font-semibold"
      >
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-control bg-accent-primary/10 text-caption font-semibold text-accent-primary"
        >
          {props.preview ? "✓" : "1"}
        </span>
        {t("deckImport.file.title")}
      </h2>
      {props.preview ? (
        <div className="flex flex-wrap items-center gap-3 rounded-control border border-border p-3">
          {/* The basis wraps the action below the name before the name gets narrower than 12rem. */}
          <p className="flex min-w-0 flex-1 basis-48 items-center gap-3">
            <AiOutlineFileText aria-hidden="true" className="shrink-0 text-accent-primary" />
            <strong className="min-w-0 break-words">{props.preview.fileName}</strong>
          </p>
          <Button variant="quiet" disabled={busy} onClick={() => props.onChooseAgain?.()}>
            {t("deckImport.file.chooseAgain")}
          </Button>
        </div>
      ) : (
        <Upload
          className="max-w-none"
          disabled={busy}
          {...(props.onChange === undefined ? {} : { onChange: props.onChange })}
        />
      )}
      {props.validating || props.pending ? (
        <p role="status" className="text-caption text-ink-muted">
          {t(props.validating ? "deckImport.status.validating" : "deckImport.status.importing")}
        </p>
      ) : null}
      {!props.preview && (
        <details>
          <summary className={summaryClass}>{t("deckImport.format.title")}</summary>
          <div className="space-y-2 rounded-control bg-canvas p-3 text-caption text-ink-muted">
            <p>{t("deckImport.format.encoding")}</p>
            <p>{t("deckImport.format.columns")}</p>
            <p>{t("deckImport.format.uniqueKey")}</p>
            <p>{t("deckImport.format.quoting")}</p>
          </div>
        </details>
      )}
    </section>
  );
};

export const DeckImportView: React.FC<DeckImportViewProps> = (props) => {
  const { t } = useTranslation();
  const [exampleId, setExampleId] = React.useState<DeckImportExampleId>("basic");
  const busy = Boolean(props.pending || props.validating);
  const example = props.examples.find((candidate) => candidate.id === exampleId);
  const reviewing = props.preview !== undefined;
  const focusedStep = React.useRef(reviewing);
  const fileHeading = React.useRef<HTMLHeadingElement>(null);
  const previewHeading = React.useRef<HTMLHeadingElement>(null);
  React.useLayoutEffect(() => {
    // Opening the page is no change of step, so it leaves the focus where it is.
    if (focusedStep.current === reviewing) return;
    focusedStep.current = reviewing;
    // The control that changed the step is gone, so focus the new step to keep the position and announce it.
    (reviewing ? previewHeading : fileHeading).current?.focus();
  }, [reviewing]);
  return (
    <section className="mx-auto w-full max-w-3xl space-y-6 text-ink">
      <div>
        <h1 className="break-words text-title font-semibold">{t("deckImport.title")}</h1>
        <p className="mt-2 max-w-prose text-body text-ink-muted">{t("deckImport.description")}</p>
      </div>
      <PreviewError error={props.previewError} />
      <ImportFileSelection {...props} headingRef={fileHeading} busy={busy} />
      {props.preview !== undefined && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void props.onImport?.(event);
          }}
        >
          <ImportPreview
            headingRef={previewHeading}
            preview={props.preview}
            busy={busy}
            pending={props.pending ?? false}
            dark={props.dark ?? false}
            deckSettings={props.deckSettings}
          />
        </form>
      )}
      {!props.preview && example && (
        <section aria-labelledby="import-examples-heading" className={panelClass}>
          <h2 id="import-examples-heading" className="text-lg font-semibold">
            {t("deckImport.sample.title")}
          </h2>
          <fieldset aria-label={t("deckImport.sample.choose")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {props.examples.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={item.id === exampleId}
                aria-controls="import-example-content"
                disabled={busy}
                onClick={() => setExampleId(item.id)}
                className="min-h-touch rounded-control border border-border bg-surface px-2 py-2 text-caption text-ink aria-pressed:border-accent-primary aria-pressed:bg-accent-primary/10 aria-pressed:font-semibold aria-pressed:text-accent-primary disabled:opacity-50"
              >
                {t(`deckImport.sample.labels.${item.id}`)}
              </button>
            ))}
          </fieldset>
          <div id="import-example-content" className="space-y-3">
            <p className="text-caption text-ink-muted">{t(`deckImport.sample.descriptions.${example.id}`)}</p>
            <CardExamples cards={example.cards} dark={props.dark ?? false} />
            <details key={example.id} data-import-sample>
              <summary className={summaryClass}>{t("deckImport.sample.source")}</summary>
              <div className="max-h-80 overflow-auto">
                <Code text={example.csv} category="plaintext" dark={props.dark ?? false} />
              </div>
            </details>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" disabled={busy} onClick={() => props.onSelectExample?.(example.id)}>
                {t("deckImport.sample.try")}
              </Button>
              <Button variant="quiet" disabled={busy} onClick={() => props.onDownloadExample?.(example.id)}>
                <AiOutlineCloudDownload aria-hidden="true" />
                {t("deckImport.sample.download")}
              </Button>
            </div>
            <p className="text-caption text-ink-muted">{t("deckImport.sample.reviewHelp")}</p>
          </div>
        </section>
      )}
    </section>
  );
};
