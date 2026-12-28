import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { replaceAuthSession } from "@/entities/auth";
import { subscribeStudyAnswerHistory, type StudyAnswerHistory } from "@/entities/study-answer";
import { useSessionRatingsState } from "./useSessionRatingsState";

vi.mock("@/shared/firebase", () => ({ db: {}, auth: {} }));
vi.mock("@/entities/study-answer", () => ({ subscribeStudyAnswerHistory: vi.fn() }));

const completion = { cardCount: 2, sessionId: "session", startedAt: 1, completedAt: 3 };
const history: StudyAnswerHistory = {
  records: [{ id: "answer", deckId: "deck", sessionId: "session", answeredAt: 3, rating: "good" }],
  source: "cache",
  truncated: false,
  invalidCount: 0,
  hasPendingWrites: false,
};
const counts = { again: 0, hard: 0, good: 1, easy: 0 };

describe("PLAYWRIGHT-STUDY-SESSION-63 session ratings source", () => {
  it.each([
    { isAnonymous: false, cached: undefined },
    { isAnonymous: true, cached: counts },
  ])("shows $cached from the cache when isAnonymous is $isAnonymous", ({ isAnonymous, cached }) => {
    // Given: A completed session of a signed-in or anonymous user.
    replaceAuthSession({ status: "authenticated", uid: "uid", isAnonymous, displayName: null });
    let receive: (value: StudyAnswerHistory) => void = () => undefined;
    vi.mocked(subscribeStudyAnswerHistory).mockImplementation((_input, onHistory) => {
      receive = onHistory;
      return () => undefined;
    });
    const { result } = renderHook(() => useSessionRatingsState("deck", completion));

    // When: The local cache answers first.
    act(() => receive(history));

    // Then: Only the anonymous user, whose answers exist nowhere else, sees counts.
    expect(result.current).toEqual(cached);

    // When: The server answers.
    act(() => receive({ ...history, source: "server" }));

    // Then: The counts are known.
    expect(result.current).toEqual(counts);
  });
});
