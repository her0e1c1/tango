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
  // Midnight moves a relative period without a new selection, so results belong to the selection. The reads that arrived
  // before stay until the moved period replaces each, because removing the daily table would close it and drop focus.
  const selection = useStudyHistoryRequest({ uid, search, retryVersion });
  const request = useStudyHistoryRequest({ uid, deckId, period, retryVersion });
  const [result, setResult] = useState<{
    selection: typeof selection;
    started?: HistoryRead;
    completed?: HistoryRead;
    error?: Error;
  }>(() => ({ selection }));

  useEffect(() => {
    if (request.uid === null || request.period === null) return;
    let active = true;
    const stops: (() => void)[] = [];
    const onError = (error: Error) => {
      if (active) setResult({ selection, error });
    };
    const onRead = (metric: "started" | "completed") => (records: StudyHistoryRecord[], fromCache: boolean) => {
      if (!active) return;
      // A later result means the Session read recovered, so the earlier error no longer describes it.
      setResult((previous) => ({
        ...(previous.selection === selection && !previous.error ? previous : { selection }),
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
  }, [request, selection]);

  return {
    setRetryVersion,
    period: request.period,
    result: result.selection === selection ? result : null,
  };
}
