import { useEffect, useState } from "react";
import { subscribeStudyAnswerHistory, type StudyAnswerHistory } from "@/entities/study-answer";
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

  useEffect(() => {
    if (request.uid === null || request.period === null) return;
    let active = true;
    const onError = (error: unknown) => {
      if (active) setResult({ request, error: error instanceof Error ? error : new Error(String(error)) });
    };
    let stop: (() => void) | undefined;
    try {
      stop = subscribeStudyAnswerHistory(
        {
          uid: request.uid,
          deckId: request.deckId,
          from: request.period.start,
          to: request.period.end,
          limit: 1000,
        },
        (history) => {
          if (active) setResult({ request, history });
        },
        onError
      );
    } catch (error) {
      onError(error);
    }
    return () => {
      active = false;
      stop?.();
    };
  }, [request]);

  return {
    request,
    result: result?.request === request ? result : null,
    retry: () => setRetryVersion((version) => version + 1),
  };
}
