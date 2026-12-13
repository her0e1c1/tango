import type * as React from "react";
import { useId } from "react";
import { AiOutlineDown, AiOutlineEye, AiOutlineGlobal, AiOutlinePlayCircle, AiOutlineTool } from "react-icons/ai";
import { FiCheckCircle } from "react-icons/fi";
import { type ControllerRenderProps, type FieldPathByValue, type UseFormReturn, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";

import type { SettingsFormValues } from "../model/queries/getSettingsFormValues";
import { Select, SettingsRow, SettingsSection, Slider, Switch } from "@/shared/ui/forms";

const repositoryUrl = "https://github.com/her0e1c1/tango";

export interface SettingsFormProps {
  form: UseFormReturn<SettingsFormValues>;
  studyPreferencesLimits: {
    maxNumberOfCardsToLearn: { min: number; max: number };
    cardInterval: { min: number; max: number };
  };
  version?: string;
  commitHash?: string;
}

/** Matches the description id `SettingsRow` renders so the control can reference it with `aria-describedby`. */
const descriptionId = (inputId: string) => `${inputId}-description`;

const SwitchRow: React.FC<{
  form: UseFormReturn<SettingsFormValues>;
  name: FieldPathByValue<SettingsFormValues, boolean>;
  inputId: string;
  copyKey: string;
}> = ({ form, name, inputId, copyKey }) => {
  const { t } = useTranslation();
  return (
    <SettingsRow inputId={inputId} label={t(`${copyKey}.label`)} description={t(`${copyKey}.help`)}>
      <Switch {...form.register(name)} id={inputId} aria-describedby={descriptionId(inputId)} />
    </SettingsRow>
  );
};

const SliderRow: React.FC<{
  field: ControllerRenderProps<SettingsFormValues, FieldPathByValue<SettingsFormValues, number>>;
  limits: { min: number; max: number };
  inputId: string;
  copyKey: string;
  valueText: string;
  valueLabel: React.ReactNode;
}> = ({ field, limits, inputId, copyKey, valueText, valueLabel }) => {
  const { t } = useTranslation();
  return (
    <SettingsRow
      inputId={inputId}
      label={t(`${copyKey}.label`)}
      description={t(`${copyKey}.help`)}
      controlPosition="second-row"
    >
      <div className="flex w-full items-center gap-2">
        <Slider
          {...field}
          value={String(field.value)}
          onChange={(event) => field.onChange(event.target.valueAsNumber)}
          min={limits.min}
          max={limits.max}
          id={inputId}
          aria-describedby={descriptionId(inputId)}
          aria-valuetext={valueText}
        />
        <span className="min-w-10 rounded-control bg-surface-muted px-2 py-1 text-center text-caption font-bold text-accent-primary">
          {valueLabel}
        </span>
      </div>
    </SettingsRow>
  );
};

export const SettingsForm: React.FC<SettingsFormProps> = (props) => {
  const { t } = useTranslation();
  const shortCommitHash = props.commitHash?.slice(0, 7);
  const commitUrl =
    props.commitHash && props.commitHash !== "unknown" ? `${repositoryUrl}/commit/${props.commitHash}` : undefined;
  const { field: maximumCardsField } = useController({
    control: props.form.control,
    name: "study.maxNumberOfCardsToLearn",
  });
  const maxNumberOfCardsToLearn = maximumCardsField.value;
  const { field: cardIntervalField } = useController({ control: props.form.control, name: "study.cardInterval" });
  const cardInterval = cardIntervalField.value;
  const idPrefix = useId();
  const languageInputId = `${idPrefix}-language`;
  const advancedHeadingId = `${idPrefix}-advanced-heading`;

  return (
    <section className="mx-auto flex w-full max-w-reading flex-col gap-4 text-ink">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h1 className="break-words text-title font-bold text-ink">{t("settings.title")}</h1>
        <p className="flex items-center gap-2 text-caption text-ink-muted">
          <FiCheckCircle aria-hidden="true" className="shrink-0 text-accent-secondary" />
          {t("settings.autoSave")}
        </p>
      </div>
      <div className="space-y-4">
        <SettingsSection
          title={t("settings.language.title")}
          description={t("settings.language.description")}
          icon={<AiOutlineGlobal />}
        >
          <SettingsRow
            inputId={languageInputId}
            label={t("settings.language.label")}
            description={t("settings.language.help")}
          >
            <Select
              {...props.form.register("language")}
              id={languageInputId}
              aria-describedby={descriptionId(languageInputId)}
              options={[
                { label: t("settings.language.system"), value: "system" },
                { label: t("settings.language.english"), value: "en" },
                { label: t("settings.language.japanese"), value: "ja" },
              ]}
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection
          title={t("settings.appearance.title")}
          description={t("settings.appearance.description")}
          icon={<AiOutlineEye />}
        >
          <SwitchRow
            form={props.form}
            name="controls.showSwipeButtonList"
            inputId={`${idPrefix}-show-swipe-controls`}
            copyKey="settings.appearance.showSwipeControls"
          />
          <SwitchRow
            form={props.form}
            name="controls.showBackTextSwipeOverlays"
            inputId={`${idPrefix}-show-back-text-swipe-overlays`}
            copyKey="settings.appearance.showBackTextSwipeOverlays"
          />
          <SwitchRow
            form={props.form}
            name="controls.showPlaybackControls"
            inputId={`${idPrefix}-show-playback-controls`}
            copyKey="settings.appearance.showPlaybackControls"
          />
          <SwitchRow
            form={props.form}
            name="controls.showCardDetails"
            inputId={`${idPrefix}-show-card-details`}
            copyKey="settings.appearance.showCardDetails"
          />
          <SwitchRow
            form={props.form}
            name="appearance.showSwipeFeedback"
            inputId={`${idPrefix}-show-swipe-feedback`}
            copyKey="settings.appearance.showSwipeFeedback"
          />
          <SwitchRow
            form={props.form}
            name="controls.showSkip"
            inputId={`${idPrefix}-show-skip`}
            copyKey="settings.appearance.showSkip"
          />
          <SwitchRow
            form={props.form}
            name="appearance.darkMode"
            inputId={`${idPrefix}-dark-mode`}
            copyKey="settings.appearance.darkMode"
          />
        </SettingsSection>

        <SettingsSection
          title={t("settings.study.title")}
          description={t("settings.study.description")}
          icon={<AiOutlinePlayCircle />}
        >
          <SwitchRow
            form={props.form}
            name="study.shuffled"
            inputId={`${idPrefix}-shuffle-cards`}
            copyKey="settings.study.shuffleCards"
          />
          <SliderRow
            field={maximumCardsField}
            limits={props.studyPreferencesLimits.maxNumberOfCardsToLearn}
            inputId={`${idPrefix}-maximum-cards`}
            copyKey="settings.study.maximumCards"
            valueText={
              maxNumberOfCardsToLearn === 0
                ? t("settings.study.maximumCards.allMatching")
                : t("settings.study.maximumCards.value", { count: maxNumberOfCardsToLearn })
            }
            valueLabel={
              maxNumberOfCardsToLearn === 0 ? t("settings.study.maximumCards.allMatching") : maxNumberOfCardsToLearn
            }
          />
          <SwitchRow
            form={props.form}
            name="study.useCardInterval"
            inputId={`${idPrefix}-use-card-interval`}
            copyKey="settings.study.respectReviewSchedule"
          />
          <SwitchRow
            form={props.form}
            name="study.defaultAutoPlay"
            inputId={`${idPrefix}-start-autoplay`}
            copyKey="settings.study.startAutoplay"
          />
          <SliderRow
            field={cardIntervalField}
            limits={props.studyPreferencesLimits.cardInterval}
            inputId={`${idPrefix}-autoplay-interval`}
            copyKey="settings.study.autoplayInterval"
            valueText={t("settings.study.autoplayInterval.value", { count: cardInterval })}
            valueLabel={t("settings.study.autoplayInterval.shortValue", { count: cardInterval })}
          />
        </SettingsSection>

        <details
          aria-labelledby={advancedHeadingId}
          className="group overflow-hidden rounded-surface border border-border bg-surface shadow-surface"
        >
          <summary
            className="flex min-h-touch cursor-pointer list-none items-center gap-3 rounded-[inherit] px-4 py-3 [&::-webkit-details-marker]:hidden"
            style={{ outlineOffset: "calc(-1 * var(--calm-focus-ring-offset))" }}
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-control bg-surface-muted text-accent-primary"
            >
              <AiOutlineTool />
            </span>
            <span className="min-w-0 flex-1">
              <h2 id={advancedHeadingId} className="text-body font-bold text-ink">
                {t("settings.advanced.title")}
              </h2>
              <span className="block text-caption text-ink-muted">{t("settings.advanced.description")}</span>
            </span>
            <AiOutlineDown
              aria-hidden="true"
              className="shrink-0 text-ink-muted transition-transform duration-normal ease-calm group-open:rotate-180"
            />
          </summary>
          <div className="border-t border-border">
            <div className="flex min-h-touch items-center justify-between gap-4 px-4 py-3">
              <span className="text-body font-medium text-ink">{t("settings.advanced.version")}</span>
              <span className="min-w-0 break-all text-right text-caption text-ink-muted">{props.version}</span>
            </div>
            <div className="flex min-h-touch items-center justify-between gap-4 border-t border-border px-4 py-3">
              <span className="text-body font-medium text-ink">{t("settings.advanced.commitHash")}</span>
              {commitUrl ? (
                <a
                  className="min-w-0 break-all text-right text-caption text-accent-primary underline underline-offset-2"
                  href={commitUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  {shortCommitHash}
                </a>
              ) : (
                <span className="min-w-0 break-all text-right text-caption text-ink-muted">{shortCommitHash}</span>
              )}
            </div>
          </div>
        </details>
      </div>
    </section>
  );
};
