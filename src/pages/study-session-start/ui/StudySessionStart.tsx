import type { TFunction } from "i18next";
import type React from "react";
import { useId, useRef } from "react";
import { AiOutlinePlayCircle } from "react-icons/ai";
import { FiChevronDown, FiFilter } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { getDateTimeFormat } from "@/shared/lib/intlFormat";

import { UnsavedDeckFilter } from "@/features/deck-filter";
import { Button } from "@/shared/ui/button";
import { SettingsRow, SettingsSection, Slider, Switch } from "@/shared/ui/forms";

export interface StudySessionStartProps {
  deckName: string;
  maxNumberOfCardsToLearn: number;
  cardsLength: number;
  hasHeldCards: boolean;
  unreadableCardCount?: number;
  /** Number of tag-matching Cards the review schedule holds back. */
  waitingCardCount: number;
  /** Earliest review time of a tag-matching Card the review schedule holds back. */
  nextDueAt: number | undefined;
  disabled?: boolean;
  selectedTagCount: number;
  filterSlot?: React.ReactNode;
  optionsSlot?: React.ReactNode;
  onClickStart: () => void;
  onClearFilters: () => void;
  /** Saves the shown filter again. Given only while the filter is not saved. */
  onRetryFilter?: (() => void) | undefined;
}

export interface StudySessionOptionsProps {
  shuffled: boolean;
  maxNumberOfCardsToLearn: number;
  maxNumberOfCardsToLearnLimits: { min: number; max: number };
  useCardInterval: boolean;
  disabled?: boolean;
  onShuffledChange: (shuffled: boolean) => void;
  onMaxNumberOfCardsToLearnChange: (maxNumberOfCardsToLearn: number) => void;
  onUseCardIntervalChange: (useCardInterval: boolean) => void;
}

// Labels, help and icon reuse the Settings Study section so both screens name the same shared preferences.
export const StudySessionOptions: React.FC<StudySessionOptionsProps> = (props) => {
  const { t } = useTranslation();
  const idPrefix = useId();
  const inputIds = {
    shuffled: `${idPrefix}-shuffle-cards`,
    maxNumberOfCardsToLearn: `${idPrefix}-maximum-cards`,
    useCardInterval: `${idPrefix}-use-card-interval`,
  };
  const allMatchingCards = props.maxNumberOfCardsToLearn === 0;
  const disabled = Boolean(props.disabled);

  return (
    <SettingsSection
      title={t("studyStart.options.title")}
      description={t("studyStart.options.sharedNote")}
      icon={<AiOutlinePlayCircle />}
    >
      <SettingsRow
        inputId={inputIds.shuffled}
        label={t("settings.study.shuffleCards.label")}
        description={t("settings.study.shuffleCards.help")}
      >
        <Switch
          id={inputIds.shuffled}
          aria-describedby={`${inputIds.shuffled}-description`}
          checked={props.shuffled}
          disabled={disabled}
          onChange={(event) => props.onShuffledChange(event.target.checked)}
        />
      </SettingsRow>
      <SettingsRow
        inputId={inputIds.maxNumberOfCardsToLearn}
        label={t("settings.study.maximumCards.label")}
        description={t("settings.study.maximumCards.help")}
        controlPosition="second-row"
      >
        <div className="flex w-full items-center gap-2">
          <Slider
            id={inputIds.maxNumberOfCardsToLearn}
            aria-describedby={`${inputIds.maxNumberOfCardsToLearn}-description`}
            aria-valuetext={
              allMatchingCards
                ? t("settings.study.maximumCards.allMatching")
                : t("settings.study.maximumCards.value", { count: props.maxNumberOfCardsToLearn })
            }
            min={props.maxNumberOfCardsToLearnLimits.min}
            max={props.maxNumberOfCardsToLearnLimits.max}
            value={String(props.maxNumberOfCardsToLearn)}
            disabled={disabled}
            onChange={(event) => props.onMaxNumberOfCardsToLearnChange(event.target.valueAsNumber)}
          />
          <span className="min-w-10 shrink-0 rounded-control bg-surface-muted px-2 py-1 text-center text-caption font-bold text-accent-primary">
            {allMatchingCards ? t("settings.study.maximumCards.allMatching") : props.maxNumberOfCardsToLearn}
          </span>
        </div>
      </SettingsRow>
      <SettingsRow
        inputId={inputIds.useCardInterval}
        label={t("settings.study.respectReviewSchedule.label")}
        description={t("settings.study.respectReviewSchedule.help")}
      >
        <Switch
          id={inputIds.useCardInterval}
          aria-describedby={`${inputIds.useCardInterval}-description`}
          checked={props.useCardInterval}
          disabled={disabled}
          onChange={(event) => props.onUseCardIntervalChange(event.target.checked)}
        />
      </SettingsRow>
    </SettingsSection>
  );
};

const formatReviewTime = (dueAt: number, language: string) =>
  getDateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(dueAt);

const getEmptyCopy = (props: StudySessionStartProps, t: TFunction, language: string) => {
  if ((props.unreadableCardCount ?? 0) > 0) return t("savedCards.invalid", { count: props.unreadableCardCount });
  if (!props.hasHeldCards) return t("studyStart.noCards");
  if (props.nextDueAt === undefined) return t("studyStart.noMatchingCards");
  return t("studyStart.nextReview", { date: formatReviewTime(props.nextDueAt, language) });
};

const getReadyCopy = (props: StudySessionStartProps, sessionCardsLength: number, t: TFunction, language: string) => {
  if (sessionCardsLength < props.cardsLength)
    return t("studyStart.limitedCards", { max: sessionCardsLength, matching: props.cardsLength });
  // The ready Cards are not all that match the filters while others wait for their review time.
  if (props.nextDueAt !== undefined)
    return t("studyStart.waitingCards", {
      count: props.waitingCardCount,
      date: formatReviewTime(props.nextDueAt, language),
    });
  return t("studyStart.matchingCards", { count: props.cardsLength });
};

export const StudySessionStart: React.FC<StudySessionStartProps> = (props) => {
  const { t, i18n } = useTranslation();
  const tagsRef = useRef<HTMLElement>(null);
  const sessionCardsLength =
    props.maxNumberOfCardsToLearn <= 0 ? props.cardsLength : Math.min(props.cardsLength, props.maxNumberOfCardsToLearn);
  const hasCards = props.cardsLength > 0;
  // Held Cards that neither match nor wait for a review can only be left out by the tag filter.
  const filteredOut = !hasCards && props.hasHeldCards && props.nextDueAt === undefined;
  const matchingCopy = hasCards
    ? getReadyCopy(props, sessionCardsLength, t, i18n.language)
    : getEmptyCopy(props, t, i18n.language);
  const sessionCardCount = t("studyStart.cardCount", { count: sessionCardsLength });
  const clearFilters = () => {
    // Clearing removes the pressed button, so first move focus to the control that shows the tag filter.
    tagsRef.current?.focus();
    props.onClearFilters();
  };

  return (
    <div
      className={`mx-auto w-full max-w-content space-y-section-gap max-md:short-screen:pb-0 md:pb-0 ${filteredOut ? "pb-[calc(12rem+env(safe-area-inset-bottom))]" : "pb-[calc(8.5rem+env(safe-area-inset-bottom))]"}`}
    >
      <header className="max-w-reading">
        <p className="text-caption font-bold uppercase tracking-wider text-accent-primary">{t("studyStart.eyebrow")}</p>
        <h1 className="mt-1 line-clamp-3 break-words text-title font-bold text-ink">{props.deckName}</h1>
      </header>
      <div className="grid items-start gap-section-gap lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
        <div className="min-w-0 space-y-section-gap lg:col-start-1 lg:row-start-1">
          <section aria-label={t("studyStart.filtersAria")} className="min-w-0 space-y-3">
            <details className="group">
              <summary
                ref={tagsRef}
                className="flex min-h-touch cursor-pointer list-none items-center gap-2 rounded-surface border border-border bg-surface px-3 py-2 text-body font-semibold text-ink shadow-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden"
              >
                <FiFilter aria-hidden="true" className="shrink-0 text-accent-primary" />
                <span>{t("deckFilter.tagFilter.title")}</span>
                <span
                  className={`ml-auto text-caption font-medium ${props.selectedTagCount === 0 ? "text-ink-muted" : "text-accent-primary"}`}
                >
                  {props.selectedTagCount === 0
                    ? t("deckFilter.tagFilter.noFilter")
                    : t("deckFilter.tagFilter.selected", { count: props.selectedTagCount })}
                </span>
                <FiChevronDown
                  aria-hidden="true"
                  className="shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <div className="mt-3">{props.filterSlot}</div>
            </details>
            <UnsavedDeckFilter onRetry={props.onRetryFilter} filterControlRef={tagsRef} />
          </section>
          {props.optionsSlot}
        </div>
        {/* One responsive summary keeps live updates and keyboard focus attached to a single CTA.
            On a short screen it follows the options, because a fixed one would cover the focused control. */}
        <section
          aria-labelledby="study-session-summary"
          className="@container fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface-elevated/95 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pl-[calc(min(5vw,var(--spacing-shell-gutter))+env(safe-area-inset-left))] pr-[calc(min(5vw,var(--spacing-shell-gutter))+env(safe-area-inset-right))] pt-3 shadow-elevated backdrop-blur-md max-md:short-screen:static md:static md:rounded-surface md:border md:bg-surface md:p-4 md:shadow-surface md:backdrop-blur-none lg:sticky lg:top-section-gap lg:col-start-2 lg:row-start-1 lg:p-5"
        >
          <div className="flex items-center gap-3 @max-2xs:flex-col @max-2xs:gap-2 @max-2xs:text-center md:block">
            <div aria-live="polite" className="min-w-0 flex-1">
              <p className="hidden text-caption font-bold uppercase tracking-wider text-accent-primary md:block">
                {t("studyStart.session")}
              </p>
              {/* When text is enlarged, the full-width Start button already shows the count. */}
              <h2
                id="study-session-summary"
                aria-label={t("studyStart.sessionCardCount", { count: sessionCardsLength })}
                className="text-body font-bold tabular-nums text-ink @max-2xs:sr-only md:mt-1 md:text-display"
              >
                {sessionCardCount}
              </h2>
              <p className="mt-0.5 wrap-anywhere break-keep text-caption text-ink-muted @max-2xs:text-balance md:mt-2 md:text-body">
                {matchingCopy}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 @max-2xs:w-full md:mt-5">
              {filteredOut ? (
                <Button variant="secondary" size="md" className="@max-2xs:px-2" onClick={clearFilters}>
                  {t("cardList.empty.clearFilters")}
                </Button>
              ) : null}
              <Button
                variant="primary"
                size="md"
                className="@max-2xs:px-2 md:px-6 md:py-3 md:text-lg"
                disabled={!hasCards || Boolean(props.disabled)}
                onClick={props.onClickStart}
              >
                {t("studyStart.start", { count: sessionCardsLength })}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
