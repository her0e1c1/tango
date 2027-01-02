import { useId, useState } from "react";
import { AiOutlineCheckCircle, AiOutlinePlayCircle } from "react-icons/ai";
import { useTranslation } from "react-i18next";
import { getDateTimeFormat, getNumberFormat } from "@/shared/lib/intlFormat";

interface StudyHistorySummaryProps {
  started: number;
  completed: number;
  chart: {
    buckets: { date: number; endDate: number; started: number; completed: number }[];
    bucketSize: number;
    maximum: number;
    ticks: number[];
  };
}

// Both series use full-strength accent tokens for contrast. Stripes distinguish Started from solid Completed
// even without color. Horizontal stripes still read as dashed at 2px wide.
// A forced palette replaces background colors and gradients with the page background, so the marks opt out and draw
// with that palette's text color instead.
const startedMark =
  "bg-[repeating-linear-gradient(to_top,var(--color-accent-primary)_0_2px,transparent_2px_4px)] forced-color-adjust-none forced-colors:[--color-accent-primary:CanvasText]";
const completedMark = "bg-accent-secondary forced-color-adjust-none forced-colors:bg-[CanvasText]";

export function StudyHistorySummary({ started, completed, chart }: StudyHistorySummaryProps) {
  const { t, i18n } = useTranslation();
  const days = getDateTimeFormat(i18n.language, { month: "short", day: "numeric" });
  const years = getDateTimeFormat(i18n.language, { year: "numeric" });
  const spansYears = new Set(chart.ticks.map((date) => years.format(date))).size > 1;
  const dates = spansYears
    ? getDateTimeFormat(i18n.language, { year: "numeric", month: "short", day: "numeric" })
    : days;
  const numbers = getNumberFormat(i18n.language);
  const barsName = useId();
  const [selectedDate, setSelectedDate] = useState<number>();
  // The newest bar stays selected until the reader picks one, and again when a new period no longer has the picked bar.
  const selected = chart.buckets.find((bucket) => bucket.date === selectedDate) ?? chart.buckets.at(-1);
  const describe = (bucket: StudyHistorySummaryProps["chart"]["buckets"][number]) =>
    `${dates.format(bucket.date)}${bucket.date === bucket.endDate ? "" : ` – ${dates.format(bucket.endDate)}`}: ${t("studyHistory.startedShort")} ${numbers.format(bucket.started)} / ${t("studyHistory.completedShort")} ${numbers.format(bucket.completed)}`;
  return (
    <>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3 text-ink">
        {(["started", "completed"] as const).map((metric) => (
          <div
            key={metric}
            className="flex min-w-0 flex-wrap items-center gap-x-2 rounded-surface border border-border bg-surface px-3 py-2 shadow-surface sm:px-5 sm:py-3"
          >
            <dt className="flex items-center gap-2 text-caption text-ink-muted">
              {metric === "started" ? (
                <AiOutlinePlayCircle aria-hidden className="shrink-0 text-accent-primary" />
              ) : (
                <AiOutlineCheckCircle aria-hidden className="shrink-0 text-accent-secondary" />
              )}
              {t(`studyHistory.${metric}Short`)}
            </dt>
            <dd className="ml-auto min-w-0 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-4xl">
              {numbers.format(metric === "started" ? started : completed)}
            </dd>
          </div>
        ))}
      </dl>
      {started === 0 && completed === 0 && <p role="status">{t("studyHistory.empty")}</p>}
      <figure className="min-w-0 rounded-surface border border-border bg-surface p-4 text-ink shadow-surface sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <figcaption className="font-semibold">
            {chart.bucketSize === 1
              ? t("studyHistory.daily")
              : t("studyHistory.groupedDays", { count: chart.bucketSize })}
          </figcaption>
          <div className="flex flex-wrap gap-4 text-caption text-ink-muted">
            <span>
              <span aria-hidden className={`mr-2 inline-block size-2.5 rounded-sm ${startedMark}`} />
              {t("studyHistory.startedShort")}
            </span>
            <span>
              <span aria-hidden className={`mr-2 inline-block size-2.5 rounded-sm ${completedMark}`} />
              {t("studyHistory.completedShort")}
            </span>
          </div>
        </div>
        <div
          className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-2"
          role="radiogroup"
          aria-label={t("studyHistory.chartHelp")}
        >
          <div
            aria-hidden
            className="flex h-32 flex-col items-end justify-between text-caption tabular-nums text-ink-muted"
          >
            <span className="-translate-y-1/2">{numbers.format(chart.maximum)}</span>
            <span>{numbers.format(chart.maximum / 2)}</span>
            <span className="translate-y-1/2">0</span>
          </div>
          <div className="relative isolate flex h-32 items-end gap-0.5 border-b border-border sm:gap-1">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-border"
            />
            {chart.buckets.map((bucket) => (
              <label
                key={bucket.date}
                className="relative flex h-full min-w-0 flex-1 cursor-pointer items-end justify-center gap-px rounded-t-sm has-checked:outline has-checked:outline-ink-muted has-focus-visible:ring-2 has-focus-visible:ring-focus sm:gap-1"
                title={describe(bucket)}
              >
                <input
                  type="radio"
                  name={barsName}
                  aria-label={describe(bucket)}
                  checked={bucket === selected}
                  className="sr-only"
                  onChange={() => setSelectedDate(bucket.date)}
                />
                <span
                  className={`max-w-3 flex-1 rounded-t-sm ${startedMark}`}
                  style={{ height: `${String((bucket.started / chart.maximum) * 100)}%` }}
                />
                <span
                  className={`max-w-3 flex-1 rounded-t-sm ${completedMark}`}
                  style={{ height: `${String((bucket.completed / chart.maximum) * 100)}%` }}
                />
              </label>
            ))}
          </div>
          <div aria-hidden className="col-start-2 flex justify-between gap-1 text-xs text-ink-muted">
            {chart.ticks.map((date) => (
              <span key={date}>
                {days.format(date)}
                {/* A line of its own keeps four dates with years within a phone's width. */}
                {spansYears && <span className="block">{years.format(date)}</span>}
              </span>
            ))}
          </div>
        </div>
        {selected !== undefined && <p className="mt-3 text-caption tabular-nums">{describe(selected)}</p>}
        <p className="sr-only">{t("studyHistory.scale", { maximum: numbers.format(chart.maximum) })}</p>
      </figure>
    </>
  );
}
