import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { routes } from "@/shared/router";
import { getDateTimeFormat } from "@/shared/lib/intlFormat";
import { AppLayout } from "@/widgets/app-layout";
import { Button } from "@/shared/ui/button";
import { Select } from "@/shared/ui/forms";
import { useStudyHistoryPageModel } from "../model/useStudyHistoryPageModel";
import { useStudyHistoryPeriodModel } from "../model/useStudyHistoryPeriodModel";
import { RecentStudySessions } from "./RecentStudySessions";
import { StudyHistorySummary } from "./StudyHistorySummary";
import { StudyHistoryPeriodPicker } from "./StudyHistoryPeriodPicker";
import { StudyHistoryTable } from "./StudyHistoryTable";

function StudyHistoryPeriodSection({
  preset,
  fields,
  maxDate,
}: {
  preset: 7 | 30 | 90 | "custom";
  fields: { startDate: string; endDate: string };
  maxDate: string;
}) {
  const { form, selectPeriod, submitRange } = useStudyHistoryPeriodModel({ fields, maxDate });

  return (
    <StudyHistoryPeriodPicker
      preset={preset}
      maxDate={maxDate}
      startDateInput={form.register("startDate")}
      endDateInput={form.register("endDate")}
      startDateError={form.formState.errors.startDate?.message}
      endDateError={form.formState.errors.endDate?.message}
      onSelectPeriod={selectPeriod}
      onSubmit={submitRange}
    />
  );
}

export function StudyHistoryPage() {
  const model = useStudyHistoryPageModel();
  const { t, i18n } = useTranslation();
  const formatDate = getDateTimeFormat(i18n.language, { dateStyle: "medium" });
  return (
    <AppLayout showHeader>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-title font-bold text-ink">{t("studyHistory.title")}</h1>
            {model.period !== null && (
              <p className="mt-1 text-caption text-ink-muted" aria-live="polite">
                {formatDate.format(model.period.start)} – {formatDate.format(model.period.end - 1)}
              </p>
            )}
          </div>
          <label
            htmlFor="study-history-deck"
            className="flex w-full flex-col gap-1 text-caption text-ink-muted sm:w-56"
          >
            {t("studyHistory.deck")}
            <Select
              id="study-history-deck"
              value={model.deckId ?? ""}
              onChange={(event) => model.selectDeck(event.target.value)}
              options={[
                ...(model.deckId === "" ? [] : [{ value: "", label: t("studyHistory.allDecks") }]),
                ...(model.deckId !== null && !model.decks.some((deck) => deck.id === model.deckId)
                  ? [
                      {
                        value: model.deckId,
                        label: t(model.status === "loading" ? "studyHistory.loading" : "studyHistory.unavailable"),
                      },
                    ]
                  : []),
                ...model.decks.map((deck) => ({ value: deck.id, label: deck.name })),
              ]}
            />
          </label>
        </div>
        <StudyHistoryPeriodSection
          preset={model.range.preset}
          fields={model.range.fields}
          maxDate={model.range.maxDate}
        />
        {model.isAnonymous ? (
          <p className="text-caption text-ink-muted">
            {t("studyHistory.anonymousHelp")}{" "}
            <Link to={routes.account.to()} className="whitespace-nowrap text-accent-primary underline">
              {t("studyHistory.anonymousLink")}
            </Link>
          </p>
        ) : null}
        {model.status === "loading" && <p role="status">{t("studyHistory.loading")}</p>}
        {model.status === "invalidRange" && <p role="alert">{t("studyHistory.invalidPeriod")}</p>}
        {model.status === "unavailable" && (
          <div role="status">
            <p>{t("studyHistory.unavailable")}</p>
            <Button onClick={() => model.selectDeck("")}>{t("studyHistory.allDecks")}</Button>
          </div>
        )}
        {model.status === "error" && (
          <div role="alert">
            <p>{t("studyHistory.error")}</p>
            <Button onClick={model.retry}>{t("studyHistory.retry")}</Button>
          </div>
        )}
        {model.summary !== null && (
          <>
            {/* Anonymous history has no cloud copy, and the notice above already says where it is kept. */}
            {model.fromCache && !model.isAnonymous ? (
              <p className="text-caption text-ink-muted">{t("studyHistory.cacheHelp")}</p>
            ) : null}
            <StudyHistorySummary
              chart={model.chart}
              started={model.summary.started}
              completed={model.summary.completed}
            />
            <RecentStudySessions
              sessions={model.recentSessions}
              renderDeckLink={(deckId, deckName) => (
                <Link to={routes.cardList.to(deckId)} className="text-accent-primary underline underline-offset-2">
                  {deckName}
                </Link>
              )}
            />
            {/* A newly selected range starts closed at its newest dates; a period that moves at midnight keeps both. */}
            <StudyHistoryTable key={model.search} days={model.summary.days} />
          </>
        )}
        <p className="text-caption text-ink-muted">{t("studyHistory.countHelp")}</p>
      </div>
    </AppLayout>
  );
}
