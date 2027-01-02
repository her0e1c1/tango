import type * as React from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import type { Deck } from "@/entities/deck";
import { DeckFilterForm } from "@/features/deck-filter";
import { AppLayout } from "@/widgets/app-layout";
import { RouteNotFound } from "@/widgets/route-not-found";
import { useStudySessionOptionsModel } from "../model/useStudySessionOptionsModel";
import { useStudySessionStartPageModel } from "../model/useStudySessionStartPageModel";
import { useStudySessionStartRouteModel } from "../model/useStudySessionStartRouteModel";
import { StudySessionOptions, StudySessionStart } from "./StudySessionStart";

const StudySessionOptionsSection: React.FC<{ disabled: boolean }> = ({ disabled }) => {
  const model = useStudySessionOptionsModel();
  return (
    <StudySessionOptions
      shuffled={model.shuffled}
      maxNumberOfCardsToLearn={model.maxNumberOfCardsToLearn}
      maxNumberOfCardsToLearnLimits={model.maxNumberOfCardsToLearnLimits}
      useCardInterval={model.useCardInterval}
      disabled={disabled}
      onShuffledChange={model.setShuffled}
      onMaxNumberOfCardsToLearnChange={model.setMaxNumberOfCardsToLearn}
      onUseCardIntervalChange={model.setUseCardInterval}
    />
  );
};

const AvailableStudySessionStartPage: React.FC<{ deck: Deck }> = ({ deck }) => {
  const model = useStudySessionStartPageModel(deck);
  return (
    <AppLayout showHeader>
      <StudySessionStart
        deckName={model.deckName}
        maxNumberOfCardsToLearn={model.maxNumberOfCardsToLearn}
        cardsLength={model.cardsLength}
        hasHeldCards={model.hasHeldCards}
        unreadableCardCount={model.unreadableCardCount}
        waitingCardCount={model.waitingCardCount}
        nextDueAt={model.nextDueAt}
        disabled={model.saving}
        onClickStart={model.start}
        onClearFilters={model.clearFilters}
        onRetryFilter={model.retryFilter}
        selectedTagCount={model.filter.selectedTags.length}
        filterSlot={
          <DeckFilterForm
            {...model.filter}
            disabled={model.startPending}
            setSelectedTags={model.setSelectedTags}
            setTagAndFilter={model.setTagAndFilter}
            tags={model.tags}
          />
        }
        optionsSlot={<StudySessionOptionsSection disabled={model.startPending} />}
      />
    </AppLayout>
  );
};

export const StudySessionStartPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  if (id === undefined) throw new Error("invalid deck id");
  const { deckId, deck } = useStudySessionStartRouteModel(id);
  if (deck === undefined) {
    return (
      <RouteNotFound
        title={t("studyStart.deckNotFound.title")}
        description={t("studyStart.deckNotFound.description")}
      />
    );
  }
  return <AvailableStudySessionStartPage key={deckId} deck={deck} />;
};
