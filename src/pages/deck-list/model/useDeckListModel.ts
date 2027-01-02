import { useNavigate } from "react-router-dom";

import { useMountedGuard } from "@/shared/lib/useMountedGuard";
import { openedFromList, routes } from "@/shared/router";

import { bootstrapSampleDeck } from "./actions/bootstrapSampleDeck";
import { exportDeck } from "./actions/exportDeck";
import { resumeStudy } from "./actions/resumeStudy";
import { getDeckListEmptyState } from "./queries/getDeckListEmptyState";
import { useDeckListState } from "./queries/useDeckListState";

export function useDeckListModel() {
  const navigate = useNavigate();
  const isMounted = useMountedGuard();
  const { studying, other, reviewNow, totals, emptyReason, continuingDeckId } = useDeckListState();

  return {
    sections: { studying, other, reviewNow, totals },
    empty: getDeckListEmptyState(emptyReason, () => void bootstrapSampleDeck()),
    continuingDeckId,
    createDeck: () => void navigate(routes.deckCreate.to()),
    importDeck: () => void navigate(routes.deckImport.to()),
    editDeck: (id: string) => void navigate(routes.deckForm.to(id), { state: openedFromList }),
    openDeck: (id: string) => void navigate(routes.cardList.to(id)),
    viewDeck: (id: string) => void navigate(routes.deckView.to(id)),
    addCards: (id: string) => void navigate(routes.cardCreate.to(id)),
    continueStudy: async (id: string) => {
      if ((await resumeStudy(id)) && isMounted()) void navigate(routes.deckStudy.to(id));
    },
    startStudy: (id: string) => void navigate(routes.deckStudyStart.to(id)),
    openHistory: (id: string) => void navigate(routes.studyHistory.to(id)),
    downloadDeck: exportDeck,
  };
}
