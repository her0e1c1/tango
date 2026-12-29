import {
  computeDecayFactor,
  createEmptyCard,
  fsrs as createScheduler,
  Rating,
  State,
  type Card as FsrsCard,
} from "ts-fsrs";
import type { StudyRating } from "@/entities/study-answer/@x/card";
import { instantSchema, fsrsStateSchema } from "./schema";
import type { FsrsState } from "./types";

const scheduler = createScheduler({
  request_retention: 0.9,
  enable_fuzz: false,
  maximum_interval: 36_500,
  enable_short_term: true,
  learning_steps: ["1m", "10m"],
  relearning_steps: ["10m"],
});
const day = 86_400_000;
const ratings = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const;
const libraryStates = { learning: State.Learning, review: State.Review, relearning: State.Relearning } as const;

function restoreCard(schedule: FsrsState, reviewedAt: number): FsrsCard {
  const saved = fsrsStateSchema.parse(schedule);
  // Round to the nearest day, so that reviews at about the same time on consecutive days are a day apart and reviews
  // within one sitting are not.
  const elapsedDays = Math.round((reviewedAt - saved.lastReviewedAt) / day);
  return {
    ...createEmptyCard(new Date(saved.dueAt)),
    stability: saved.stability,
    difficulty: saved.difficulty,
    scheduled_days: saved.scheduledDays,
    learning_steps: saved.learningSteps,
    reps: saved.reps,
    lapses: saved.lapses,
    state: libraryStates[saved.state],
    // The scheduler uses this only to count the days between two UTC dates. Give it the date that yields elapsedDays, so
    // that the count does not depend on whether 00:00 UTC falls between the reviews.
    last_review: new Date(reviewedAt - elapsedDays * day),
  };
}

// Returns how long after `at` the number of days counted since the last review increases.
export function getTimeToNextElapsedDay(lastReviewedAt: number, at: number): number {
  return day - ((at - lastReviewedAt + day / 2) % day);
}

export function calculateFsrsState(schedule: FsrsState | null, rating: StudyRating, answeredAt: number): FsrsState {
  const at = instantSchema.parse(answeredAt);
  // Another device with a clock ahead can save a later review. The scheduler throws for a time before the last
  // review's UTC date, so schedule from the last review at the earliest.
  const reviewedAt = Math.max(at, schedule?.lastReviewedAt ?? at);
  const previous = schedule === null ? createEmptyCard(new Date(at)) : restoreCard(schedule, reviewedAt);
  const { card } = scheduler.next(previous, new Date(reviewedAt), ratings[rating]);
  return fsrsStateSchema.parse({
    state: card.state === State.Learning ? "learning" : card.state === State.Review ? "review" : "relearning",
    dueAt: card.due.getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    lastReviewedAt: reviewedAt,
    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
  });
}

// Explicit null represents an unrated card.
export function classifyFsrsState(
  fsrs: FsrsState | null,
  now: number
): { status: "new" } | { status: "due" | "future"; dueAt: number } {
  const at = instantSchema.parse(now);
  if (fsrs === null) return { status: "new" };
  const { dueAt } = fsrsStateSchema.parse(fsrs);
  return { status: dueAt <= at ? "due" : "future", dueAt };
}

export const studyRetentionTarget = scheduler.parameters.request_retention;

export function getStudyRetrievability(schedule: FsrsState, at: number): number {
  const saved = fsrsStateSchema.parse(schedule);
  // Preserve fractional days so memory strength changes continuously between reviews.
  const elapsedDays = Math.max(0, instantSchema.parse(at) - saved.lastReviewedAt) / day;
  const { decay, factor } = computeDecayFactor(scheduler.parameters.w);
  // The library rounds probabilities to eight decimals, obscuring changes at millisecond boundaries.
  return (1 + (factor * elapsedDays) / saved.stability) ** decay;
}
