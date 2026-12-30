import { createEmptyCard, fsrs as createScheduler, Rating, State, type Card as FsrsCard } from "ts-fsrs";
import { describe, expect, it } from "vitest";
import { calculateFsrsState, classifyFsrsState, getStudyRetrievability } from "./fsrs";
import type { FsrsState } from "./types";

const at = Date.UTC(2026, 8, 22);
const day = 86_400_000;
const reviewed: FsrsState = {
  state: "review",
  dueAt: at + 10 * day,
  stability: 10,
  difficulty: 5,
  lastReviewedAt: at,
  reps: 3,
  lapses: 1,
  scheduledDays: 10,
  learningSteps: 0,
};
const library = createScheduler({
  request_retention: 0.9,
  enable_fuzz: false,
  maximum_interval: 36_500,
  enable_short_term: true,
  learning_steps: ["1m", "10m"],
  relearning_steps: ["10m"],
});
const grades = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const;

// The oracle uses only the pinned library and specification settings, independently of the application adapter.
function referenceState(card: FsrsCard): FsrsState {
  if (card.state === State.New || !card.last_review) throw new Error("The reference card must have been reviewed");
  return {
    state: ({ [State.Learning]: "learning", [State.Review]: "review", [State.Relearning]: "relearning" } as const)[
      card.state
    ],
    dueAt: card.due.getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    lastReviewedAt: card.last_review.getTime(),
    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
  };
}

describe("Card FSRS scheduling", () => {
  // @document unit/fsrs/scheduling FSRS Scheduling Unit | Check FSRS scheduling, state transitions and validation against the reference algorithm. [AGENTS](./AGENTS.md)
  // @case UNIT-FSRS-SCHEDULING-01 scheduling 1 write normal
  // @title Schedule an unrated card from its first rating
  it.each(["again", "hard", "good", "easy"] as const)(
    "UNIT-FSRS-SCHEDULING-01 starts learning with the selected %s rating",
    (rating) => {
      // Given: An unrated card has no learning state at t0 (2026-09-22 00:00 UTC).
      const expected = library.next(createEmptyCard(new Date(at)), at, grades[rating]).card;
      // When: Answer again, hard, good or easy at t0.
      const result = calculateFsrsState(null, rating, at);

      // Then: Easy starts review. Again, Hard and Good start learning. Every grade sets one review and zero lapses with a later due time.
      // Then: The same input reproduces the reference state with positive stability and difficulty from 1 to 10.
      expect(result).toEqual(referenceState(expected));
      expect(result).toMatchObject({ state: rating === "easy" ? "review" : "learning", reps: 1, lapses: 0 });
      expect(result.dueAt).toBeGreaterThan(at);
      expect(result.stability).toBeGreaterThan(0);
      expect(result.difficulty).toBeGreaterThanOrEqual(1);
      expect(result.difficulty).toBeLessThanOrEqual(10);
      expect(calculateFsrsState(null, rating, at)).toEqual(result);
    }
  );

  // @case UNIT-FSRS-SCHEDULING-02 scheduling 2 write normal
  // @title Update the learning phase and lapse count at the due time
  // | Before | Grade | After | Additional lapses |
  // | --- | --- | --- | --- |
  // | learning | again | learning | 0 |
  // | learning | easy | review | 0 |
  // | learning, last step | hard | learning | 0 |
  // | learning, last step | good | review | 0 |
  // | review | again | relearning | 1 |
  // | review | hard / good / easy | review | 0 |
  // | relearning | again | relearning | 0 |
  // | relearning | good / easy | review | 0 |
  it.each([
    ["learning", "again", "learning", 0],
    ["learning", "easy", "review", 0],
    ["lastStep", "hard", "learning", 0],
    ["lastStep", "good", "review", 0],
    ["review", "again", "relearning", 1],
    ["review", "hard", "review", 0],
    ["review", "good", "review", 0],
    ["review", "easy", "review", 0],
    ["relearning", "again", "relearning", 0],
    ["relearning", "good", "review", 0],
    ["relearning", "easy", "review", 0],
  ] as const)(
    "UNIT-FSRS-SCHEDULING-02 updates %s with %s to %s and adds %i lapses",
    (phase, rating, nextPhase, addedLapses) => {
      // Given: A card is learning, reviewing or relearning. The last learning step follows a first Good.
      const learning = library.next(createEmptyCard(new Date(at)), at, Rating.Again).card;
      const review = library.next(learning, learning.due, Rating.Easy).card;
      const relearning = library.next(review, review.due, Rating.Again).card;
      const lastStep = library.next(createEmptyCard(new Date(at)), at, Rating.Good).card;
      const previous = { learning, lastStep, review, relearning }[phase];
      const input = referenceState(previous);
      const unchanged = structuredClone(input);
      const answeredAt = previous.due.getTime();

      // When: Apply each grade at the previous due time.
      const result = calculateFsrsState(input, rating, answeredAt);

      // Then: The state and lapse count follow the table, reviews increase by one and the input stays unchanged.
      expect(result).toEqual(referenceState(library.next(previous, answeredAt, grades[rating]).card));
      expect(result).toMatchObject({
        state: nextPhase,
        lapses: input.lapses + addedLapses,
        reps: input.reps + 1,
        lastReviewedAt: answeredAt,
      });
      expect(input).toEqual(unchanged);
    }
  );

  // @case UNIT-FSRS-SCHEDULING-03 scheduling 3 write normal
  // @title Continue restored history with the same schedule as uninterrupted learning
  // | History | Grade | Time |
  // | --- | --- | --- |
  // | None | again | t0 + 1 day |
  // | again | hard | Previous due + 1 day |
  // | again → hard | easy | Previous due + 1 day |
  // | again → hard → easy | again | Previous due + 1 day |
  // | again → hard → easy → again | good | Previous due + 1 day |
  // | good | good | Previous due + 1 day |
  // | good | hard | Previous due + 1 day |
  it.each([
    [[], "again"],
    [["again"], "hard"],
    [["again", "hard"], "easy"],
    [["again", "hard", "easy"], "again"],
    [["again", "hard", "easy", "again"], "good"],
    [["good"], "good"],
    [["good"], "hard"],
  ] as const)("UNIT-FSRS-SCHEDULING-03 continues restored history %j with %s", (history, rating) => {
    // Given: A prior history has been restored.
    let previous = createEmptyCard(new Date(at));
    for (const priorRating of history) {
      previous = library.next(previous, previous.due.getTime() + day, grades[priorRating]).card;
    }
    const input: FsrsState | null = history.length === 0 ? null : structuredClone(referenceState(previous));
    const unchanged = structuredClone(input);
    const answeredAt = previous.due.getTime() + day;
    const expected = library.next(previous, answeredAt, grades[rating]).card;

    // When: Apply the next rating.
    const result = calculateFsrsState(input, rating, answeredAt);

    // Then: The state equals uninterrupted reference learning and the input is unchanged.
    expect(result).toEqual(referenceState(expected));
    expect(calculateFsrsState(input, rating, answeredAt)).toEqual(result);
    expect(input).toEqual(unchanged);
  });

  // @case UNIT-FSRS-SCHEDULING-04 scheduling 4 write error
  // @title Reject an invalid answer time or prior learning state
  // | Invalid input | Value | Other conditions |
  // | --- | --- | --- |
  // | Time | -1, NaN, t0 + 0.5 | New card |
  // | Stability | 0 | Reviewed card at due time |
  // | Difficulty | 11 | Reviewed card at due time |
  // | Lapses | 4 for 3 reviews | Reviewed card at due time |
  it.each([
    ["negative answer time", null, -1],
    ["NaN answer time", null, NaN],
    ["fractional answer time", null, at + 0.5],
    ["zero stability", { ...reviewed, stability: 0 }, reviewed.dueAt],
    ["difficulty outside the range", { ...reviewed, difficulty: 11 }, reviewed.dueAt],
    ["lapses exceeding reviews", { ...reviewed, lapses: 4 }, reviewed.dueAt],
  ])("UNIT-FSRS-SCHEDULING-04 rejects %s", (_label, input, answeredAt) => {
    // Given: A timestamp or prior state is invalid.
    const unchanged = structuredClone(input);
    // When: Submit a good rating.
    // Then: The rating is rejected and the original state remains unchanged.
    expect(() => calculateFsrsState(input, "good", answeredAt)).toThrow();
    expect(input).toEqual(unchanged);
  });

  // @case UNIT-FSRS-SCHEDULING-05 scheduling 5 write error
  // @title Schedule from the last review when the answer time is earlier
  // | Answer time | Last review |
  // | --- | --- |
  // | t0 + 1 day - 1 min | t0 + 1 day + 30 min |
  it.each(["again", "hard", "good", "easy"] as const)(
    "UNIT-FSRS-SCHEDULING-05 schedules %s from a last review on a later UTC day",
    (rating) => {
      // Given: Another device with a clock ahead reviewed the card at 00:30 UTC on the next day.
      const reviewedAt = at + day + 30 * 60_000;
      const input = calculateFsrsState(null, "good", reviewedAt);
      const unchanged = structuredClone(input);
      // When: Answer at 23:59 UTC on the earlier day.
      const result = calculateFsrsState(input, rating, at + day - 60_000);

      // Then: The state equals answering at the last review time and the input is unchanged.
      expect(result).toEqual(calculateFsrsState(input, rating, reviewedAt));
      expect(result).toMatchObject({ lastReviewedAt: reviewedAt, reps: 2 });
      expect(input).toEqual(unchanged);
    }
  );

  // @case UNIT-FSRS-SCHEDULING-06 scheduling 6 write normal
  // @title Count the nearest number of elapsed days across a UTC date change
  // | First rating | Time since the first rating | Days counted | Days until the next review |
  // | --- | --- | --- | --- |
  // | good | 11 min | 0 | 2 |
  // | good | 12 hours - 1 ms | 0 | 2 |
  // | good | 12 hours | 1 | 7 |
  // | good | 23 hours 45 min | 1 | 7 |
  // | easy | 11 min | 0 | 9 |
  // | easy | 23 hours 45 min | 1 | 13 |
  it.each([
    ["good", 11 * 60_000, 0, 2],
    ["good", day / 2 - 1, 0, 2],
    ["good", day / 2, 1, 7],
    ["good", day - 15 * 60_000, 1, 7],
    ["easy", 11 * 60_000, 0, 9],
    ["easy", day - 15 * 60_000, 1, 13],
  ] as const)(
    "UNIT-FSRS-SCHEDULING-06 schedules a card first rated %s after %i ms as %i days later in %i days",
    (firstRating, elapsed, countedDays, scheduledDays) => {
      // Given: A new card was first rated at 23:55 UTC, five minutes before the UTC date changes.
      const reviewedAt = at + day - 5 * 60_000;
      const input = calculateFsrsState(null, firstRating, reviewedAt);
      const first = library.next(createEmptyCard(new Date(at)), at, grades[firstRating]).card;
      const expected = referenceState(library.next(first, at + countedDays * day, Rating.Good).card);
      // When: Rate it good after the listed time.
      const answeredAt = reviewedAt + elapsed;
      const result = calculateFsrsState(input, "good", answeredAt);

      // Then: The next review follows the table and the state equals a reference rating after the counted days.
      expect(result).toEqual({
        ...expected,
        scheduledDays,
        dueAt: answeredAt + scheduledDays * day,
        lastReviewedAt: answeredAt,
      });
    }
  );
});

describe("Card FSRS classification", () => {
  // @document unit/fsrs/classification FSRS Classification Unit | Check how new cards and exact review boundaries affect eligibility. [AGENTS](./AGENTS.md)
  // @case UNIT-FSRS-CLASSIFICATION-01 classification 1 read normal
  it("UNIT-FSRS-CLASSIFICATION-01 classifies explicit absence as new", () => {
    // Given: A card has an explicit null learning state.
    // When: Classify the card.
    // Then: It is new.
    expect(classifyFsrsState(null, at)).toEqual({ status: "new" });
  });

  // @case UNIT-FSRS-CLASSIFICATION-02 classification 2 read normal
  // @title Become due at the exact review deadline
  // | Reference time | Result |
  // | --- | --- |
  // | 1 ms before due | future |
  // | Due time | due |
  // | 1 ms after due | due |
  it.each(["learning", "review", "relearning"] as const)(
    "UNIT-FSRS-CLASSIFICATION-02 compares the exact deadline during %s",
    (state) => {
      // Given: The card has a learning, review or relearning deadline.
      const input = { ...reviewed, state };
      const unchanged = structuredClone(input);
      // When: Compare the reference time to its due time.
      // Then: Eligibility changes exactly at the deadline.
      expect(classifyFsrsState(input, input.dueAt - 1)).toEqual({ status: "future", dueAt: input.dueAt });
      expect(classifyFsrsState(input, input.dueAt)).toEqual({ status: "due", dueAt: input.dueAt });
      expect(classifyFsrsState(input, input.dueAt + 1)).toEqual({ status: "due", dueAt: input.dueAt });
      expect(input).toEqual(unchanged);
    }
  );

  // @case UNIT-FSRS-CLASSIFICATION-03 classification 3 read error
  // @title Reject missing or malformed learning states
  it.each([
    ["missing state", undefined],
    ["empty state", {}],
    ["NaN deadline", { ...reviewed, dueAt: NaN }],
  ])("UNIT-FSRS-CLASSIFICATION-03 rejects %s", (_label, input) => {
    // Given: The state is undefined, an empty object, or a reviewed card with a NaN deadline.
    // When: Classify the card.
    // Then: The state is rejected.
    expect(() => classifyFsrsState(input as FsrsState, at)).toThrow();
  });

  // @case UNIT-FSRS-CLASSIFICATION-04 classification 4 read error
  // @title Reject invalid reference times for new and reviewed cards
  it.each([null, reviewed])("UNIT-FSRS-CLASSIFICATION-04 rejects invalid reference times for %j", (input) => {
    // Given: A new or reviewed Card is checked with a negative, NaN, or fractional reference time.
    const unchanged = structuredClone(input);
    for (const invalidAt of [-1, NaN, at + 0.5]) {
      // When: Classify the Card at each invalid reference time.
      // Then: Reject that time without changing the original learning state.
      expect(() => classifyFsrsState(input, invalidAt)).toThrow();
    }

    expect(input).toEqual(unchanged);
  });
});

describe("Card FSRS retrievability", () => {
  // @document unit/fsrs/retrievability FSRS Retrievability Unit | Check recall probability for elapsed time and stability, including invalid inputs. [AGENTS](./AGENTS.md)
  // @case UNIT-FSRS-RETRIEVABILITY-01 retrievability 1 read normal
  // @title Return full recall up to the last review time
  it.each([at - 1, at])("UNIT-FSRS-RETRIEVABILITY-01 returns full retrievability at %i", (calculatedAt) => {
    // Given: A reviewed card has a known last review time.
    const input = { ...reviewed };
    const unchanged = structuredClone(input);
    // When: Calculate recall at the last review and one millisecond before it.
    // Then: Both results are 100%.
    expect(getStudyRetrievability(input, calculatedAt)).toBe(1);
    expect(input).toEqual(unchanged);
  });

  // @case UNIT-FSRS-RETRIEVABILITY-02 retrievability 2 read normal
  it("UNIT-FSRS-RETRIEVABILITY-02 continuously reflects fractional days", () => {
    // Given: A reviewed Card has stability ten days and elapsed times of six hours, twelve hours, one day minus a millisecond, and one day.
    const elapsedTimes = [6 * 60 * 60 * 1000, 12 * 60 * 60 * 1000, day - 1, day];
    let previousProbability = 1;
    for (const elapsed of elapsedTimes) {
      // When: Calculate recall at each elapsed time.
      const probability = getStudyRetrievability(reviewed, at + elapsed);
      // Then: Each finite probability is between zero and one, matches the reference curve, and decreases from the preceding value.
      expect(Number.isFinite(probability)).toBe(true);
      expect(probability).toBeGreaterThan(0);
      expect(probability).toBeLessThan(1);
      expect(probability).toBeCloseTo(library.forgetting_curve(elapsed / day, 10), 8);
      expect(previousProbability).toBeGreaterThan(probability);
      previousProbability = probability;
    }
    // When: Compare recall one millisecond before and exactly at the one-day boundary.
    // Then: The difference is less than one millionth without rounding elapsed time to whole days.
    expect(getStudyRetrievability(reviewed, at + day - 1) - getStudyRetrievability(reviewed, at + day)).toBeLessThan(
      1e-6
    );
  });

  // @case UNIT-FSRS-RETRIEVABILITY-03 retrievability 3 read normal
  it("UNIT-FSRS-RETRIEVABILITY-03 reflects stability relative to ninety percent retention", () => {
    // Given: Reviewed Cards have stability values of five, ten, and twenty days.
    // When: Calculate each Card's recall ten days after its last review.
    const lessStable = getStudyRetrievability({ ...reviewed, stability: 5 }, at + 10 * day);
    const target = getStudyRetrievability({ ...reviewed, stability: 10 }, at + 10 * day);
    const moreStable = getStudyRetrievability({ ...reviewed, stability: 20 }, at + 10 * day);
    for (const probability of [lessStable, target, moreStable]) {
      // Then: Every probability is finite and between zero and one. Recall is below, at, or above ninety percent for the respective stability.
      expect(Number.isFinite(probability)).toBe(true);
      expect(probability).toBeGreaterThanOrEqual(0);
      expect(probability).toBeLessThanOrEqual(1);
    }
    expect(lessStable).toBeLessThan(0.9);
    expect(target).toBeCloseTo(0.9, 8);
    expect(moreStable).toBeGreaterThan(0.9);
  });

  // @case UNIT-FSRS-RETRIEVABILITY-04 retrievability 4 read error
  // @title Reject invalid times and zero stability when estimating recall
  // | Invalid input | Values | Other conditions |
  // | --- | --- | --- |
  // | Time | -1, NaN, t0 + 0.5 | Reviewed card |
  // | Stability | 0 | Reviewed card at t0 + 1 day |
  it.each([
    ["negative calculation time", reviewed, -1],
    ["NaN calculation time", reviewed, NaN],
    ["fractional calculation time", reviewed, at + 0.5],
    ["zero stability", { ...reviewed, stability: 0 }, at + day],
  ])("UNIT-FSRS-RETRIEVABILITY-04 rejects %s", (_label, input, calculatedAt) => {
    // Given: The reference time or stability is invalid.
    const unchanged = structuredClone(input);
    // When: Estimate recall.
    // Then: The invalid input is rejected and the original state remains unchanged.
    expect(() => getStudyRetrievability(input, calculatedAt)).toThrow();
    expect(input).toEqual(unchanged);
  });
});
