import { studyPreferencesLimits, updatePreferences, usePreferences } from "@/entities/preference";

// These are the shared Study preferences that Settings edits, not a per-session copy.
export function useStudySessionOptionsModel() {
  const { study } = usePreferences();

  return {
    shuffled: study.shuffled,
    maxNumberOfCardsToLearn: study.maxNumberOfCardsToLearn,
    maxNumberOfCardsToLearnLimits: studyPreferencesLimits.maxNumberOfCardsToLearn,
    useCardInterval: study.useCardInterval,
    setShuffled: (shuffled: boolean) => updatePreferences({ study: { shuffled } }),
    setMaxNumberOfCardsToLearn: (maxNumberOfCardsToLearn: number) =>
      updatePreferences({ study: { maxNumberOfCardsToLearn } }),
    setUseCardInterval: (useCardInterval: boolean) => updatePreferences({ study: { useCardInterval } }),
  };
}
