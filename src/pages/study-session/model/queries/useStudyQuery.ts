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
    swipeActions: preferences.controls,
    showViewMode: preferences.controls.showViewMode,
    showBack: preferences.controls.showBack,
    showHelp: preferences.controls.showHelp,
    viewMode: preferences.controls.viewMode,
    playbackControlsAvailable,
    useCardInterval: preferences.study.useCardInterval,
    showCardDetails: preferences.controls.showCardDetails,
    showPlaybackControls: preferences.controls.showPlaybackControls,
    showSwipeButtonList: preferences.controls.showSwipeButtonList,
    showBackTextSwipeOverlays: preferences.controls.showBackTextSwipeOverlays,
    showSkip: preferences.controls.showSkip,
    // Show answer joins the dock only beside another control, so turning every control off still removes the dock.
    hasDockControls:
      preferences.controls.showSwipeButtonList ||
      preferences.controls.showSkip ||
      (preferences.controls.showPlaybackControls && playbackControlsAvailable),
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
