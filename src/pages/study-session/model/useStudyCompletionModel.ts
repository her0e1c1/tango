import { useNavigate } from "react-router-dom";
import type { Deck } from "@/entities/deck";
import { routes } from "@/shared/router";
import { useNextStudy } from "./queries/useNextStudy";

export function useStudyCompletionModel(deck: Deck) {
  const navigate = useNavigate();
  return {
    next: useNextStudy(deck),
    // The finished session must not stay reachable through browser back.
    back: () => void navigate(routes.deckList.to(), { replace: true }),
    studyNext: () => void navigate(routes.deckStudyStart.to(deck.id), { replace: true }),
  };
}
