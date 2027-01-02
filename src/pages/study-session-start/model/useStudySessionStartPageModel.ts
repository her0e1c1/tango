import { useEffect, useState } from "react";
import { useMountedGuard } from "@/shared/lib/useMountedGuard";
import { useNavigate } from "react-router-dom";
import { routes } from "@/shared/router";

import { useAuth } from "@/entities/auth";
import { type Deck, useDeck } from "@/entities/deck";
import { useStudySession } from "@/entities/study-session";
import { useDeckFilterDraft, updateDeckFilterDraft } from "@/features/deck-filter";

import { startStudySession } from "./actions/startStudySession";
import { useStudyStartShortcut } from "./actions/useStudyStartShortcut";
import { useStudySessionStartState } from "./queries/useStudySessionStartState";

export function useStudySessionStartRouteModel(deckId: string) {
  const deck = useDeck(deckId);
  return { deckId, deck };
}

// A start stays pending from the click until navigation, so its conditions cannot change after they were read.
type StartState = { status: "idle" } | { status: "starting" } | { status: "started"; sessionId: string };

export function useStudySessionStartPageModel(deck: Deck) {
  const navigate = useNavigate();
  const isMounted = useMountedGuard();
  const [startState, setStartState] = useState<StartState>({ status: "idle" });
  const session = useStudySession(deck.id);
  const { uid } = useAuth();
  const filter = useDeckFilterDraft(uid, deck);
  const filterUpdate = { uid, deckId: deck.id, draft: filter.values };
  // Build the session from the latest selection, even while its autosave is still pending.
  const state = useStudySessionStartState(deck.id, filter.values);
  const startPending = startState.status !== "idle";
  const saving = filter.saving || startPending;
  const start = () => {
    if (saving) return;
    setStartState({ status: "starting" });
    void startStudySession(deck.id, filter.values).then((sessionId) => {
      if (isMounted()) setStartState(sessionId === undefined ? { status: "idle" } : { status: "started", sessionId });
    });
  };
  const startedSessionId = startState.status === "started" ? startState.sessionId : undefined;
  useEffect(() => {
    if (startedSessionId === undefined || session?.sessionId !== startedSessionId) return;
    void navigate(routes.deckStudy.to(deck.id), { replace: true });
  }, [deck.id, navigate, startedSessionId, session?.sessionId]);
  useStudyStartShortcut(start, { saving, cardCount: state.cardsLength });

  return {
    deckName: deck.name,
    maxNumberOfCardsToLearn: state.maxNumberOfCardsToLearn,
    cardsLength: state.cardsLength,
    hasHeldCards: state.hasHeldCards,
    unreadableCardCount: state.unreadableCardCount,
    waitingCardCount: state.waitingCardCount,
    nextDueAt: state.nextDueAt,
    tags: state.tags,
    filter: filter.values,
    saving,
    startPending,
    start,
    setSelectedTags: (selectedTags: string[]) => updateDeckFilterDraft({ selectedTags }, filterUpdate),
    clearFilters: () => updateDeckFilterDraft({ selectedTags: [] }, filterUpdate),
    setTagAndFilter: (tagAndFilter: boolean) => updateDeckFilterDraft({ tagAndFilter }, filterUpdate),
  };
}
