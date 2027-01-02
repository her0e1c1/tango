import type * as React from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { CardView, FrontText } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import { RouteFeedback } from "@/shared/ui/route-feedback";
import { AppLayout } from "@/widgets/app-layout";
import { RouteNotFound } from "@/widgets/route-not-found";

import { useStudySessionPageModel } from "../model/useStudySessionPageModel";
import { CardPlayer, CardOverlay } from "@/features/card-player";
import { useStudySessionRouteModel } from "../model/useStudySessionRouteModel";
import { useStudyCompletionModel } from "../model/useStudyCompletionModel";
import { StudySaveControls } from "./StudySaveControls";
import { StudyCompletion } from "./StudyCompletion";
import { formatReviewInterval } from "./formatReviewInterval";

const StudyCompletionContainer: React.FC<{
  deck: Deck;
  completion: Parameters<typeof useStudyCompletionModel>[1];
}> = ({ deck, completion }) => {
  const { ratings, next, back, studyNext } = useStudyCompletionModel(deck, completion);
  return (
    <StudyCompletion
      cardCount={completion.cardCount}
      ratings={ratings}
      next={next}
      onClickBack={back}
      onClickStudyNext={studyNext}
    />
  );
};

const StudySessionContainer: React.FC<{ deck: Deck }> = ({ deck }) => {
  const { t, i18n } = useTranslation();
  const {
    surfaceRef,
    goBack,
    toggleViewMode,
    toggleShowViewMode,
    toggleShowBack,
    toggleShowHelp,
    toggleShowCardDetails,
    toggleShowPlaybackControls,
    toggleShowSkip,
    toggleShowSwipeButtonList,
    query,
    ratingIntervals,
    pageState,
    toggleBackText,
    toggleAutoPlay,
    openHelp,
    closeHelp,
    changeIndex,
    skip,
    swipeUp,
    swipeDown,
    swipeLeft,
    swipeRight,
  } = useStudySessionPageModel(deck.id);

  if (pageState.completion != null) {
    return (
      <AppLayout showHeader>
        <StudyCompletionContainer deck={deck} completion={pageState.completion} />
      </AppLayout>
    );
  }

  if (query.status !== "studying") {
    const backAction = { label: t("studySession.completion.back"), onClick: goBack };
    // Offline, the last answer stays pending until the connection returns, so this screen needs its own way out.
    if (pageState.swipePending)
      return <RouteFeedback title={t("studySession.savingAnswer")} tone="loading" primaryAction={backAction} />;
    return query.status === "preparing" ? (
      <RouteFeedback title={t("studySession.loading")} tone="loading" />
    ) : (
      <RouteFeedback title={t("studySession.unavailable")} tone="not-found" primaryAction={backAction} />
    );
  }

  const blocked = pageState.swipePending;
  // View mode has its own exit, and revealing from it would only leave view mode. While an answer saves, the
  // saving status takes the slot so the one-row dock on short screens still fits.
  const offerShowAnswer = query.hasDockControls && !query.viewMode && !blocked;
  const captions = {
    cardSwipeUp: t(`studySession.actionLabels.${query.swipeActions.cardSwipeUp}`),
    cardSwipeDown: t(`studySession.actionLabels.${query.swipeActions.cardSwipeDown}`),
    cardSwipeLeft: t(`studySession.actionLabels.${query.swipeActions.cardSwipeLeft}`),
    cardSwipeRight: t(`studySession.actionLabels.${query.swipeActions.cardSwipeRight}`),
  };
  const swipeActions = {
    disabled: blocked,
    disabledDirections: {
      cardSwipeUp: query.swipeActions.cardSwipeUp === "DoNothing",
      cardSwipeDown: query.swipeActions.cardSwipeDown === "DoNothing",
      cardSwipeLeft: query.swipeActions.cardSwipeLeft === "DoNothing",
      cardSwipeRight: query.swipeActions.cardSwipeRight === "DoNothing",
    },
    captions,
    hints: Object.fromEntries(
      Object.entries(ratingIntervals).map(([direction, interval]) => [
        direction,
        formatReviewInterval(interval, i18n.language),
      ])
    ),
    labels: {
      cardSwipeUp: `${t("studySession.swipeActions.up")}: ${captions.cardSwipeUp}`,
      cardSwipeDown: `${t("studySession.swipeActions.down")}: ${captions.cardSwipeDown}`,
      cardSwipeLeft: `${t("studySession.swipeActions.left")}: ${captions.cardSwipeLeft}`,
      cardSwipeRight: `${t("studySession.swipeActions.right")}: ${captions.cardSwipeRight}`,
    },
    onClickUp: swipeUp,
    onClickDown: swipeDown,
    onClickLeft: swipeLeft,
    onClickRight: swipeRight,
  };

  return (
    <AppLayout fullscreen showHeader={false}>
      <CardPlayer
        cardKey={query.card.id}
        surfaceRef={surfaceRef}
        viewMode={query.viewMode}
        onToggleViewMode={toggleViewMode}
        onBack={goBack}
        onToggleCardDetails={toggleShowCardDetails}
        onToggleHelp={toggleShowHelp}
        onToggleSwipeControls={toggleShowSwipeButtonList}
        onTogglePlaybackControls={toggleShowPlaybackControls}
        onToggleSkipControls={toggleShowSkip}
        showBackText={pageState.showBackText}
        showViewMode={query.showViewMode}
        onToggleShowViewMode={toggleShowViewMode}
        showBack={query.showBack}
        onToggleShowBack={toggleShowBack}
        showHelp={query.showHelp}
        showCardDetails={query.showCardDetails}
        showSwipeControls={query.showSwipeButtonList}
        showPlaybackControls={query.showPlaybackControls}
        showSkipControls={query.showSkip}
        playbackControlsAvailable={query.playbackControlsAvailable}
        help={{
          open: pageState.helpOpen,
          rows: query.helpRows,
          onOpen: openHelp,
          onClose: closeHelp,
        }}
        onFrontClick={toggleBackText}
        onAnswerClick={toggleBackText}
        onSwipeUp={swipeActions.onClickUp}
        onSwipeDown={swipeActions.onClickDown}
        onSwipeLeft={swipeActions.onClickLeft}
        onSwipeRight={swipeActions.onClickRight}
        {...(query.showBackTextSwipeOverlays && !blocked
          ? {
              backTextOverlay: {
                onClickLeft: swipeActions.onClickLeft,
                onClickRight: swipeActions.onClickRight,
              },
            }
          : {})}
        frontTextSlot={
          <FrontText
            viewMode={query.viewMode}
            category={query.card.category}
            text={query.card.frontText}
            onClick={toggleBackText}
          />
        }
        cardOverlaySlot={<CardOverlay fsrs={query.card.fsrs} />}
        backTextSlot={<CardView {...query.card.back} variant="bare" />}
        actionSlot={
          pageState.swipePending || query.showSkip || offerShowAnswer ? (
            <StudySaveControls
              pending={pageState.swipePending}
              showSkip={query.showSkip}
              answerShown={pageState.showBackText}
              {...(offerShowAnswer ? { onShowAnswer: toggleBackText } : {})}
              onSkip={skip}
            />
          ) : undefined
        }
        controller={{
          disabled: blocked,
          autoPlay: pageState.autoPlay,
          index: query.session.currentIndex,
          numberOfCards: query.session.cardCount,
          onChange: changeIndex,
          onToggleAutoPlay: toggleAutoPlay,
        }}
        swipeButtonList={swipeActions}
      />
    </AppLayout>
  );
};

export const StudySessionPage: React.FC = () => {
  const { t } = useTranslation();
  const params = useParams();
  const deckId = params.id;
  if (deckId == null) throw new Error("invalid deck id");

  const deck = useStudySessionRouteModel(deckId);

  // Study lifecycle mutates session state, so an unavailable route Deck must not mount it.
  if (deck == null) {
    return (
      <RouteNotFound title={t("studySession.unavailable")} description={t("studyStart.deckNotFound.description")} />
    );
  }

  // Study state belongs to one route Deck, so id changes start a fresh Page lifecycle.
  return <StudySessionContainer key={deckId} deck={deck} />;
};
