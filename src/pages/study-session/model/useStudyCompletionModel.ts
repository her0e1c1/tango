import { useNavigate } from "react-router-dom";
import type { Deck } from "@/entities/deck";
import { routes } from "@/shared/router";
import { useNextStudy } from "./queries/useNextStudy";
import type { StudyCompletion } from "./store";
import { useSessionRatingsState } from "./useSessionRatingsState";

export function useStudyCompletionModel(deck: Deck, completion: StudyCompletion) {
  const navigate = useNavigate();
  return {
    ratings: useSessionRatingsState(deck.id, completion),
    next: useNextStudy(deck),
    // The finished session must not stay reachable through browser back.
    back: () => void navigate(routes.deckList.to(), { replace: true }),
    studyNext: () => void navigate(routes.deckStudyStart.to(deck.id), { replace: true }),
  };
}
