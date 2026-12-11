import { useCardsByDeckId, useHasCards } from "@/entities/card";
import type { Card } from "@/entities/card";
import { getCategory, isHighlightLanguage, useDeck } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { resolveStudySession, useStudySession, useRemoteStudySessionsLoading } from "@/entities/study-session";
import { buildCardPlayerHelpRows } from "@/features/card-player";

export type StudySessionState = ReturnType<typeof resolveStudySession<Card>>;

export const useStudyQuery = (deckId: string) => {
  const { cards } = useCardsByDeckId(deckId);
  const hasCards = useHasCards();
  const deck = useDeck(deckId);
  const preferences = usePreferences();
  const { controls } = preferences;
  const session = useStudySession(deckId);
  const remoteLoading = useRemoteStudySessionsLoading();
  const sessionState =
    session === undefined && remoteLoading
      ? { status: "preparing" as const }
      : resolveStudySession(session, cards, hasCards);
  const playbackControlsAvailable = preferences.study.cardInterval > 0;
  const query = {
    cards,
    sessionState,
    swipeActions: controls,
    showViewMode: controls.showViewMode,
    showBack: controls.showBack,
    showHelp: controls.showHelp,
    viewMode: controls.viewMode,
    playbackControlsAvailable,
    useCardInterval: preferences.study.useCardInterval,
    showCardDetails: controls.showCardDetails,
    showPlaybackControls: controls.showPlaybackControls,
    showSwipeButtonList: controls.showSwipeButtonList,
    showBackTextSwipeOverlays: controls.showBackTextSwipeOverlays,
    showSkip: controls.showSkip,
    // Show answer joins the dock only beside another control, so turning every control off still removes the dock.
    hasDockControls:
      controls.showSwipeButtonList || controls.showSkip || (controls.showPlaybackControls && playbackControlsAvailable),
    helpRows: buildCardPlayerHelpRows(preferences),
  };
  if (deck == null || sessionState.status !== "studying")
    return {
      ...query,
      status: sessionState.status === "preparing" && deck != null ? ("preparing" as const) : ("invalid" as const),
    };
  const category = getCategory(deck.category, sessionState.card.tags);
  return {
    ...query,
    status: "studying" as const,
    session: { currentIndex: sessionState.session.currentIndex, cardCount: sessionState.session.cardOrderIds.length },
    card: {
      id: sessionState.card.id,
      frontText: sessionState.card.frontText,
      fsrs: sessionState.card.fsrs,
      category,
      back: {
        text: sessionState.card.backText,
        category,
        code: isHighlightLanguage(category),
        dark: preferences.appearance.darkMode,
      },
    },
  };
};
