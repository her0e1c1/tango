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

export function useStudySessionStartPageModel(deck: Deck) {
  const navigate = useNavigate();
  const isMounted = useMountedGuard();
  const [pendingSessionId, setPendingSessionId] = useState<string | undefined>(undefined);
  const session = useStudySession(deck.id);
  const { uid } = useAuth();
  const filter = useDeckFilterDraft(uid, deck);
  const filterUpdate = { uid, deckId: deck.id, draft: filter.values };
  // Build the session from the latest selection, even while its autosave is still pending.
  const state = useStudySessionStartState(deck.id, filter.values);
  const saving = filter.saving || pendingSessionId !== undefined;
  const start = () => {
    if (saving) return;
    void startStudySession(deck.id, filter.values).then((sessionId) => {
      if (sessionId !== undefined && isMounted()) setPendingSessionId(sessionId);
    });
  };
  useEffect(() => {
    if (pendingSessionId === undefined || session?.sessionId !== pendingSessionId) return;
    void navigate(routes.deckStudy.to(deck.id), { replace: true });
  }, [deck.id, navigate, pendingSessionId, session?.sessionId]);
  useStudyStartShortcut(start, { saving, cardCount: state.cardsLength });

  return {
    deckName: deck.name,
    maxNumberOfCardsToLearn: state.maxNumberOfCardsToLearn,
    cardsLength: state.cardsLength,
    tags: state.tags,
    filter: { ...filter.values, saving },
    start,
    setSelectedTags: (selectedTags: string[]) => updateDeckFilterDraft({ selectedTags }, filterUpdate),
    setTagAndFilter: (tagAndFilter: boolean) => updateDeckFilterDraft({ tagAndFilter }, filterUpdate),
  };
}
