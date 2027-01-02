import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/entities/auth";
import { useDecks } from "@/entities/deck";
import { changeStudyHistoryFilters } from "./actions/changeStudyHistoryFilters";
import { retryStudyHistory } from "./actions/retryStudyHistory";
import { getStudyHistoryRange } from "./queries/getStudyHistoryRange";
import { getStudyHistoryView } from "./queries/getStudyHistoryView";
import { useStudyHistoryState } from "./useStudyHistoryState";
import { useStudyHistoryClock } from "./useStudyHistoryClock";
import { useStudyAnswerHistoryState } from "./useStudyAnswerHistoryState";
import { getStudyAnswerHistoryView } from "./queries/getStudyAnswerHistoryView";

export function useStudyHistoryPageModel() {
  const [params, setParams] = useSearchParams();
  const deckId = params.get("deckId");
  const { uid, isAnonymous } = useAuth();
  const decks = useDecks();
  const search = params.toString();
  const { today, setToday } = useStudyHistoryClock(uid, search);
  const range = getStudyHistoryRange(params, today);
  const history = useStudyHistoryState(uid || null, search, deckId, range.period);
  const answers = useStudyAnswerHistoryState(uid || null, deckId, range.period, isAnonymous);
  const answerHistory = getStudyAnswerHistoryView(answers, decks);
  const view = getStudyHistoryView(uid, decks, deckId, history);
  return {
    ...view,
    answerHistory,
    isAnonymous,
    deckId,
    search,
    period: history.period,
    range,
    retry: () => retryStudyHistory(setToday, history.setRetryVersion, answers.setRetryVersion),
    // Render each filter change synchronously, so the next change starts from the URL this one wrote.
    selectDeck: (id: string) => setParams(changeStudyHistoryFilters(params, { deckId: id }), { flushSync: true }),
  };
}
