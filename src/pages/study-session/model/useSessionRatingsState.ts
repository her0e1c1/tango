import { useEffect, useState } from "react";
import { useAuth } from "@/entities/auth";
import type { DeckId } from "@/entities/deck";
import { subscribeStudyAnswerHistory, type StudyRating } from "@/entities/study-answer";
import { countSessionRatings } from "./queries/countSessionRatings";
import type { StudyCompletion } from "./store";

/** Reads the saved answers so a resumed session also counts the ratings given before it was left. */
export function useSessionRatingsState(
  deckId: DeckId,
  { sessionId, startedAt, completedAt }: StudyCompletion
): Record<StudyRating, number> | undefined {
  const { uid, isAnonymous } = useAuth();
  const [ratings, setRatings] = useState<Record<StudyRating, number>>();
  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
      stop = subscribeStudyAnswerHistory(
        { uid, deckId, from: startedAt, to: completedAt + 1, limit: 1000 },
        ({ records, source, truncated }) => {
          // The cache may lack ratings from another device, but it is the only source for an anonymous user.
          if (source === "cache" && !isAnonymous) return;
          setRatings(truncated ? undefined : countSessionRatings(records, sessionId));
        },
        () => setRatings(undefined)
      );
    } catch {
      // The counts are supplementary, so a failed read leaves them unknown without blocking the next action.
    }
    return () => stop?.();
  }, [uid, isAnonymous, deckId, sessionId, startedAt, completedAt]);
  return ratings;
}
