import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { routes } from "@/shared/router";

import { useAuth } from "@/entities/auth";
import { type Deck, useDeck } from "@/entities/deck";
import { useStudySession } from "@/entities/study-session";
import { useDeckFilterDraft, updateDeckFilterDraft } from "@/features/deck-filter";

import { useStudySessionStartMachine } from "./actions/useStudySessionStartMachine";
import { useStudyStartShortcut } from "./actions/useStudyStartShortcut";
import { useStudySessionStartState } from "./queries/useStudySessionStartState";

export function useStudySessionStartRouteModel(deckId: string) {
  const deck = useDeck(deckId);
  return { deckId, deck };
}

export function useStudySessionStartPageModel(deck: Deck) {
  const navigate = useNavigate();
  const { send, startPending, startedSessionId } = useStudySessionStartMachine();
  const session = useStudySession(deck.id);
  const { uid } = useAuth();
  const filter = useDeckFilterDraft(uid, deck);
  const filterUpdate = { uid, deckId: deck.id, draft: filter.values };
  // Preview the latest selection while its autosave is still pending.
  const state = useStudySessionStartState(deck.id, filter.values);
  const saving = filter.saving || startPending;
  const start = () => {
    if (!saving) send({ type: "start", deckId: deck.id, filter: filter.values });
  };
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
    nextDueAt: state.nextDueAt,
    tags: state.tags,
    filter: filter.values,
    saving,
    startPending,
    start,
    setSelectedTags: (selectedTags: string[]) => updateDeckFilterDraft({ selectedTags }, filterUpdate),
    setTagAndFilter: (tagAndFilter: boolean) => updateDeckFilterDraft({ tagAndFilter }, filterUpdate),
  };
}
