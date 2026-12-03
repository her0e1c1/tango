import { useState } from "react";
import type { StudyAnswerHistory } from "@/entities/study-answer";
import type { StudyHistoryPeriod } from "@/entities/study-session";
import { useStudyHistoryRequest } from "./useStudyHistoryRequest";

export function useStudyAnswerHistoryState(
  uid: string | null,
  deckId: string | null,
  period: StudyHistoryPeriod | null,
  isAnonymous: boolean
) {
  const [retryVersion, setRetryVersion] = useState(0);
  const request = useStudyHistoryRequest({ uid, deckId, period, isAnonymous, retryVersion });
  const [result, setResult] = useState<{ request: typeof request; history?: StudyAnswerHistory; error?: Error } | null>(
    null
  );
  return { request, result: result?.request === request ? result : null, setResult, setRetryVersion };
}
