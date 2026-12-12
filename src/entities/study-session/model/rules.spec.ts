import { calculateFsrsState } from "@/test/studyStateFixtures";
import { describe, expect, it, vi } from "vitest";
import { createCard } from "@/test/factories";

import { resolveStudySession, selectStudyCardsWithDeadline } from "./rules";
import {
  canChangeStudySession,
  claimStudySessionChange,
  createStudyRun,
  isStudySessionChangePending,
  planStudySessionChange,
  settleStudySessionChange,
} from "./progress";
import type { StudySession } from "./types";

const session: StudySession = {
  sessionId: "session-1",
  deckId: "deck-1",
  cardOrderIds: ["card-1", "card-2", "card-3"],
  currentIndex: 1,
  lastStudiedAt: 0,
  remote: { uid: "uid", startedAt: 0 },
};

describe("study card selection [PLAYWRIGHT-STUDY-SESSION-START-04] [PLAYWRIGHT-DECK-LIST-06 PLAYWRIGHT-DECK-LIST-28] [PLAYWRIGHT-DECK-LIST-29]", () => {
  const filter = { selectedTags: ["selected"], tagAndFilter: false };
  const due = calculateFsrsState(null, "good", 0);
  const card = { ...createCard({ id: "due", tags: ["selected"] }), fsrs: due };
  it.each([true, false])("applies tags and deadlines with interval=%s", (useInterval) => {
    // Given: Prepare `cards`, `before` and any shared test state below.
    const cards = [
      card,
      { ...card, id: "future-latest", fsrs: { ...due, dueAt: due.dueAt + 30 } },
      { ...card, id: "new", fsrs: null },
      { ...card, id: "other-tag", tags: ["other"] },
      { ...card, id: "other-tag-future", tags: ["other"], fsrs: { ...due, dueAt: due.dueAt + 1 } },
      { ...card, id: "future-earliest", fsrs: { ...due, dueAt: due.dueAt + 10 } },
      { ...card, id: "future-middle", fsrs: { ...due, dueAt: due.dueAt + 20 } },
    ];
    const before = structuredClone(cards);

    // When: Exercise `selectStudyCardsWithDeadline` with the prepared inputs.
    const selected = selectStudyCardsWithDeadline(cards, filter, useInterval, due.dueAt);

    // Then: Verify the expected result in the assertions below.
    expect(selected.cards.map(({ id }) => id)).toEqual(
      useInterval ? ["due", "new"] : ["due", "future-latest", "new", "future-earliest", "future-middle"]
    );
    expect(selected.nextDueAt).toBe(useInterval ? due.dueAt + 10 : undefined);
    expect(cards).toEqual(before);
  });
  it("rejects malformed FSRS state instead of classifying it as new", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `selectStudyCardsWithDeadline` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(() =>
      selectStudyCardsWithDeadline([{ ...card, fsrs: { ...due, reps: 0 } }], filter, true, due.dueAt)
    ).toThrow();
  });
});

describe("Study progress [PLAYWRIGHT-STUDY-SESSION-02] [PLAYWRIGHT-STUDY-SESSION-24] [PLAYWRIGHT-STUDY-SESSION-26] [PLAYWRIGHT-STUDY-SESSION-29] [PLAYWRIGHT-STUDY-SESSION-33]", () => {
  it("keeps the last Card active on a move and completes it on a rating or skip", () => {
    // Given: A three-Card run is on its second Card.
    expect(canChangeStudySession(undefined, session, { type: "MOVE", index: 2 })).toBe(true);

    // When: The learner moves to the last Card.
    const moved = planStudySessionChange(session, { type: "MOVE", index: 2 });

    // Then: The run remains active and autoplay cannot move any further.
    expect(moved).toEqual({ session: { ...session, currentIndex: 2 }, endReason: null });
    if (!moved) throw new Error("Expected a forward move");
    expect(canChangeStudySession(undefined, moved.session, { type: "MOVE", index: 3 })).toBe(false);

    // When: The learner rates or skips that Card.
    const completed = planStudySessionChange(moved.session, { type: "ADVANCE" });

    // Then: Completion preserves the last valid position.
    expect(completed).toEqual({ session: moved.session, endReason: "completed" });
  });

  it("completes a one-Card run at index zero", () => {
    // Given: The first Card is also the last.
    const single = { ...session, cardOrderIds: ["card-1"], currentIndex: 0 };
    // When: The learner finishes that Card.
    const result = planStudySessionChange(single, { type: "ADVANCE" });
    // Then: The run ends at its only Card.
    expect(result).toEqual({ session: single, endReason: "completed" });
  });

  it.each([-1, 0, 1, 1.5, 3])("rejects a move to index %s", (index) => {
    // Given: The current position is 1 in a three-Card run.
    const active = { ...session, currentIndex: 1 };
    // When: The target is not a later Card in the order.
    const change = planStudySessionChange(active, { type: "MOVE", index });
    // Then: There is no progress to persist.
    expect(change).toBeUndefined();
  });

  it("advances exactly once and preserves that position on abandonment", () => {
    // Given: The first of three Cards is active.
    const first = { ...session, currentIndex: 0 };
    // When: The learner skips the first Card.
    const advanced = planStudySessionChange(first, { type: "ADVANCE" });
    // Then: The second Card becomes active.
    expect(advanced).toEqual({ session, endReason: null });

    // When: The learner explicitly abandons the run at the second Card.
    const abandoned = planStudySessionChange(session, { type: "ABANDON" });
    // Then: The run ends without advancing or completing.
    expect(abandoned).toEqual({ session, endReason: "abandoned" });
  });
});

describe("Study run saves [PLAYWRIGHT-STUDY-SESSION-62]", () => {
  it("accepts no other command for a run until its change settles", () => {
    // Given: A run has claimed a move for its second Card.
    const run = createStudyRun();
    expect(claimStudySessionChange(run, session, { type: "MOVE", index: 2 })).toEqual({
      session: { ...session, currentIndex: 2 },
      endReason: null,
    });

    // When: Ratings, moves and abandonment arrive before the save settles.
    const accepted = (["ADVANCE", "ABANDON"] as const).map((type) => canChangeStudySession(run, session, { type }));

    // Then: The run stays pending and rejects them.
    expect(isStudySessionChangePending(run)).toBe(true);
    expect(accepted).toEqual([false, false]);
    expect(claimStudySessionChange(run, session, { type: "MOVE", index: 2 })).toBeUndefined();

    // When: The save fails.
    settleStudySessionChange(run, false);

    // Then: The run accepts an explicit retry.
    expect(isStudySessionChangePending(run)).toBe(false);
    expect(canChangeStudySession(run, session, { type: "MOVE", index: 2 })).toBe(true);
  });

  it("accepts a retry after a saved ending is restored", () => {
    // Given: A run on its last Card has saved its completion.
    const last = { ...session, currentIndex: 2 };
    const run = createStudyRun();
    expect(claimStudySessionChange(run, last, { type: "ADVANCE" })).toEqual({ session: last, endReason: "completed" });

    // When: The local write is acknowledged and the cloud later restores the run.
    settleStudySessionChange(run, true);

    // Then: The restored run can complete again.
    expect(isStudySessionChangePending(run)).toBe(false);
    expect(claimStudySessionChange(run, last, { type: "ADVANCE" })).toEqual({ session: last, endReason: "completed" });
  });
});

describe("resolveStudySession [PLAYWRIGHT-STUDY-SESSION-26]", () => {
  const cards = [{ id: "card-1", frontText: "front" }];

  it("resolves the Card at the active session position", () => {
    // Given: Prepare `activeSession` and any shared test state below.
    const activeSession = { ...session, currentIndex: 0 };

    // When: Evaluate `resolveStudySession` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(resolveStudySession(activeSession, cards)).toEqual({
      status: "studying",
      session: activeSession,
      card: cards[0],
    });
  });

  it("waits while Cards have not loaded", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `resolveStudySession` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(resolveStudySession(session, [])).toEqual({ status: "preparing" });
  });

  it("rejects a missing session, empty position, or absent loaded Card", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `resolveStudySession` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(resolveStudySession(undefined, cards)).toEqual({ status: "invalid" });
    expect(resolveStudySession({ ...session, cardOrderIds: [] }, [])).toEqual({ status: "invalid" });
    expect(resolveStudySession(session, cards)).toEqual({ status: "invalid" });
  });
});

vi.mock("@/shared/firebase", () => ({ db: {} }));
