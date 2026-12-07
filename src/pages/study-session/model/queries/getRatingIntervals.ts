import { calculateFsrsState } from "@/entities/card";
import type { SwipeDirection } from "@/entities/preference";
import { swipeActionRatings } from "./planStudySessionSwipe";
import type { useStudyQuery } from "./useStudyQuery";

const directions: readonly SwipeDirection[] = ["cardSwipeUp", "cardSwipeDown", "cardSwipeLeft", "cardSwipeRight"];

// Uses the same calculation as the save path, so each preview equals the interval a rating at `at` would store.
export const getRatingIntervals = (
  query: ReturnType<typeof useStudyQuery>,
  at: number
): Partial<Record<SwipeDirection, number>> => {
  // Sessions ignore due dates when the review schedule is off, so a preview would not describe the next showing.
  if (query.status !== "studying" || !query.useCardInterval) return {};
  const schedule = query.card.fsrs;
  // `at` trails a schedule change by one render, and another device's review can be later still. The scheduler
  // throws for a time before the last review's UTC date, so preview from the last review at the earliest.
  const previewAt = Math.max(at, schedule?.lastReviewedAt ?? at);
  const intervals: Partial<Record<SwipeDirection, number>> = {};
  for (const direction of directions) {
    const rating = swipeActionRatings[query.swipeActions[direction]];
    if (rating !== undefined) intervals[direction] = calculateFsrsState(schedule, rating, previewAt).dueAt - previewAt;
  }
  return intervals;
};
