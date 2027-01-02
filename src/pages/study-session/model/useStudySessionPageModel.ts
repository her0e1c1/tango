import { useEffect, useLayoutEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  type SwipeDirection,
  toggleViewMode,
  toggleShowViewMode,
  toggleShowBack,
  toggleShowHelp,
  toggleShowCardDetails,
  toggleShowPlaybackControls,
  toggleShowSkip,
  toggleShowSwipeButtonList,
} from "@/entities/preference";
import { routes } from "@/shared/router";
import { useStudyShortcuts } from "./useStudyShortcuts";
import { useAuth } from "@/entities/auth";
import { useSnapshotTime } from "@/entities/card";
import type { DeckId } from "@/entities/deck";
import { closeHelp } from "./actions/closeHelp";
import { enterStudySessionPage } from "./actions/enterStudySessionPage";
import { hideBackText } from "./actions/hideBackText";
import { maintainStudySession } from "./actions/maintainStudySession";
import { openHelp } from "./actions/openHelp";
import { swipeCard } from "./actions/swipeCard";
import { toggleAutoPlay } from "./actions/toggleAutoPlay";
import { toggleBackText } from "./actions/toggleBackText";
import { updateStudyIndex } from "./actions/updateStudyIndex";
import { useAutoPlay } from "./actions/useAutoPlay";
import { getRatingIntervals } from "./queries/getRatingIntervals";
import { useStudyQuery } from "./queries/useStudyQuery";
import { useStudySessionPageState } from "./queries/useStudySessionPageState";
import { submitStudyAction } from "./actions/submitStudyAction";

export function useStudySessionPageModel(deckId: DeckId) {
  const navigate = useNavigate();
  const { uid } = useAuth();
  const query = useStudyQuery(deckId);
  const studyingCard = query.status === "studying" ? query.card : undefined;
  const at = useSnapshotTime(studyingCard?.id, studyingCard?.fsrs ?? null);
  const pageState = useStudySessionPageState(uid, deckId);
  useEffect(() => enterStudySessionPage(uid, deckId), [uid, deckId]);
  useEffect(() => maintainStudySession(deckId), [deckId, query.sessionState.status]);
  // Any session update can change the Card, such as one from another device or a local move whose save is still pending.
  // The layout phase closes the previous Card's answer before the browser paints the next Card.
  useLayoutEffect(() => hideBackText(), [studyingCard?.id]);
  useAutoPlay(query.sessionState);
  const swipe = async (direction: SwipeDirection) => {
    if (await swipeCard(deckId, direction)) await navigate(routes.deckList.to(), { replace: true });
  };
  const surfaceRef = useRef<HTMLDivElement>(null);
  useStudyShortcuts({
    surfaceRef,
    onSwipe: (direction) => void swipe(direction),
    onRate: (action) => void submitStudyAction(deckId, action),
    status: query.status,
    helpOpen: pageState.helpOpen,
    showBackText: pageState.showBackText,
  });

  return {
    surfaceRef,
    goBack: () => void navigate(routes.deckList.to()),
    toggleViewMode,
    toggleShowViewMode,
    toggleShowBack,
    toggleShowHelp,
    toggleShowCardDetails,
    toggleShowPlaybackControls,
    toggleShowSkip,
    toggleShowSwipeButtonList,
    query,
    ratingIntervals: getRatingIntervals(query, at),
    pageState,
    toggleBackText,
    toggleAutoPlay,
    openHelp,
    closeHelp,
    changeIndex: (index: number) => void updateStudyIndex(deckId, index),
    skip: () => void submitStudyAction(deckId, "GoToNextCard"),
    swipeUp: () => void swipe("cardSwipeUp"),
    swipeDown: () => void swipe("cardSwipeDown"),
    swipeLeft: () => void swipe("cardSwipeLeft"),
    swipeRight: () => void swipe("cardSwipeRight"),
  };
}
