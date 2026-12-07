import type { SwipeAction } from "@/entities/preference";
import type { StudyRating } from "@/entities/study-answer";
import { resolveStudySession, type StudySession } from "@/entities/study-session";

type StudySessionSwipePlan =
  | { effect: "none" }
  | { effect: "exit" }
  | { effect: "next"; rating: StudyRating | undefined };

export const swipeActionRatings: Partial<Record<SwipeAction, StudyRating>> = {
  RateAgain: "again",
  RateHard: "hard",
  RateGood: "good",
  RateEasy: "easy",
};

// Resolves the action and rating only when the current session and Card still exist.
export const planStudySessionSwipe = (
  session: StudySession | undefined,
  cards: readonly { id: string }[],
  swipeAction: SwipeAction
): StudySessionSwipePlan => {
  if (session == null || swipeAction === "DoNothing") return { effect: "none" };
  if (swipeAction === "GoBack") return { effect: "exit" };
  if (resolveStudySession(session, cards).status !== "studying") return { effect: "none" };
  return { effect: "next", rating: swipeActionRatings[swipeAction] };
};
