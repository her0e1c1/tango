import { useEffect, useState } from "react";
import { useStudyHistoryRequest } from "./useStudyHistoryRequest";
import { subscribeStudyHistory, type StudyHistoryPeriod, type StudyHistoryRecord } from "@/entities/study-session";

type HistoryRead = { records: StudyHistoryRecord[]; fromCache: boolean };

export function useStudyHistoryState(
  uid: string | null,
  search: string,
  deckId: string | null,
  period: StudyHistoryPeriod | null
) {
  const [retryVersion, setRetryVersion] = useState(0);
  const request = useStudyHistoryRequest({ uid, search, deckId, period, retryVersion });
  const [result, setResult] = useState<{
    request: typeof request;
    started?: HistoryRead;
    completed?: HistoryRead;
    error?: Error;
  }>(() => ({ request }));

  useEffect(() => {
    if (request.uid === null || request.period === null) return;
    let active = true;
    const stops: (() => void)[] = [];
    const onError = (error: Error) => {
      if (active) setResult({ request, error });
    };
    const onRead = (metric: "started" | "completed") => (records: StudyHistoryRecord[], fromCache: boolean) => {
      if (!active) return;
      // A later result means the Session read recovered, so the earlier error no longer describes it.
      setResult((previous) => ({
        ...(previous.request === request && !previous.error ? previous : { request }),
        [metric]: { records, fromCache },
      }));
    };
    try {
      for (const metric of ["started", "completed"] as const) {
        stops.push(
          subscribeStudyHistory(
            { uid: request.uid, period: request.period, deckId: request.deckId, metric },
            onRead(metric),
            onError
          )
        );
      }
    } catch (error) {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
    return () => {
      active = false;
      for (const stop of stops) stop();
    };
  }, [request]);

  // Midnight moves a relative period without a new selection. The records it still covers stay until the moved period is
  // read, because removing the daily table in between would close it and drop keyboard focus.
  const isSameSelection =
    result.request.uid === request.uid &&
    result.request.search === request.search &&
    result.request.retryVersion === request.retryVersion;

  return {
    setRetryVersion,
    period: request.period,
    result: isSameSelection ? result : null,
  };
}
