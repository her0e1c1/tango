/**
 * @file Exercises visible session state and preserves the legacy browser backup.
 */

import { afterAll, afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { act, renderHook } from "@testing-library/react";
import { deleteApp, getApp } from "firebase/app";
import { Timestamp, type QuerySnapshot } from "firebase/firestore";
import {
  subscribeStudyHistory,
  subscribeStudySessions,
  startStudy as startRemoteStudy,
  setStudySessionIndex,
  abandonStudySession,
  touchStudySession,
  writeStudySessionPosition,
} from "../api/firestore";
import { replaceAuthSession } from "@/entities/auth";
import type { StudySession } from "./types";
import { useRemoteStudySessionsLoading, useStudySession, useStudySessions } from "./hooks";
import { startStudy } from "@/test/utils/entityFixtures";
import { clearStudySessions, getStudySession, setStudySessionOwner, studySessionStore } from "./store";

const STUDY_STORAGE_KEY = "tango-study";

// Starts a deterministic study session from the supplied Card order.
const startSession = (deckId: string, cardOrderIds: string[]): void => {
  startStudy(
    deckId,
    cardOrderIds.map((id, numberOfSeen) => ({ id, difficulty: 5, numberOfSeen })),
    { shuffled: false, maxNumberOfCardsToLearn: 0 },
    "uid"
  );
};

describe("study store [PLAYWRIGHT-STUDY-SESSION-START-04] [PLAYWRIGHT-STUDY-SESSION-24]", () => {
  const store = studySessionStore;

  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    store.setState({ sessionsByDeckId: {} });
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    clearStudySessions();
    vi.unstubAllGlobals();
  });

  it("keeps independent study sessions for multiple decks", () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.useFakeTimers();
    vi.setSystemTime(1000);

    // When: Exercise `startSession` with the prepared inputs.
    startSession("deck-1", ["card-1", "card-2"]);
    vi.setSystemTime(2000);
    startSession("deck-2", ["card-3"]);

    // Then: Verify the expected result in the assertions below.
    expect(store.getState().sessionsByDeckId).toEqual({
      "deck-1": {
        sessionId: expect.any(String),
        deckId: "deck-1",
        cardOrderIds: ["card-1", "card-2"],
        currentIndex: 0,
        lastStudiedAt: 1000,
        remote: { uid: "uid", startedAt: 1000 },
      },
      "deck-2": {
        sessionId: expect.any(String),
        deckId: "deck-2",
        cardOrderIds: ["card-3"],
        currentIndex: 0,
        lastStudiedAt: 2000,
        remote: { uid: "uid", startedAt: 2000 },
      },
    });
  });

  it.each([
    ["uid-a", true, true],
    ["uid-b", false, true],
    [undefined, false, false],
  ] as const)(
    "[UNIT-STORE-STUDY-04] preserves only the new owner's sessions and loading state (owner=%s)",
    async (ownerUid, retained, loading) => {
      // Given: Prepare `expected`, `listener`, `sessions` and any shared test state below.
      const expected = [
        {
          sessionId: "session-a",
          deckId: "deck-a",
          cardOrderIds: ["a3", "a1", "a2"],
          currentIndex: 1,
          lastStudiedAt: 300,
          remote: { uid: "uid-a", startedAt: 100, createdAt: 100 },
        },
        {
          sessionId: "session-b",
          deckId: "deck-b",
          cardOrderIds: ["b2", "b1"],
          currentIndex: 0,
          lastStudiedAt: 500,
          remote: { uid: "uid-a", startedAt: 200, createdAt: 200 },
        },
      ];
      onTestFinished(subscribeStudySessions("uid-a", vi.fn()));
      const listener = await currentListener();
      listener.next({
        metadata: { fromCache: false, hasPendingWrites: false },
        docs: expected.map((session) => ({
          id: session.sessionId,
          data: () => ({
            uid: "uid-a",
            deckId: session.deckId,
            cardOrderIds: session.cardOrderIds,
            currentIndex: session.currentIndex,
            lastStudiedAt: session.lastStudiedAt,
            startedAt: Timestamp.fromMillis(session.remote.startedAt),
            createdAt: Timestamp.fromMillis(session.remote.createdAt),
            updatedAt: Timestamp.fromMillis(600),
            endedAt: null,
            endReason: null,
          }),
        })),
      } as unknown as QuerySnapshot);
      const sessions = { "deck-a": expected[0], "deck-b": expected[1] };
      // When: Exercise `renderHook` with the prepared inputs.
      const { result } = renderHook(() => ({
        sessions: useStudySessions(),
        deckA: useStudySession("deck-a"),
        deckB: useStudySession("deck-b"),
        loading: useRemoteStudySessionsLoading(),
      }));
      // Then: Verify the expected result in the assertions below.
      expect(result.current).toEqual({ sessions, deckA: expected[0], deckB: expected[1], loading: false });

      // When: Exercise `act` with the prepared inputs.
      act(() => setStudySessionOwner(ownerUid));

      // Then: Verify the expected result in the assertions below.
      expect(result.current).toEqual({
        sessions: retained ? sessions : {},
        deckA: retained ? expected[0] : undefined,
        deckB: retained ? expected[1] : undefined,
        loading,
      });
      expect(getStudySession("deck-a")).toEqual(retained ? expected[0] : undefined);
      expect(getStudySession("deck-b")).toEqual(retained ? expected[1] : undefined);
    }
  );

  it("clears the visible session without deleting the legacy backup", () => {
    // Given: Use this case's inputs and any shared test setup.
    localStorage.setItem(STUDY_STORAGE_KEY, "legacy backup");
    startSession("deck-1", ["card-1"]);
    // When: Exercise `clearStudySessions` with the prepared inputs.
    clearStudySessions();
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession("deck-1")).toBeUndefined();
    expect(localStorage.getItem(STUDY_STORAGE_KEY)).toBe("legacy backup");
  });
  it.each([false, true])(
    "[UNIT-STORE-STUDY-11] retains progress and reports sync errors to current and later history readers (loaded=%s)",
    async (loaded) => {
      // Given: Prepare `expected`, `stopInitial`, `initial` and any shared test state below.
      const expected = loaded
        ? [
            {
              sessionId: "session-a",
              deckId: "deck-a",
              cardOrderIds: ["a1", "a2"],
              currentIndex: 0,
              lastStudiedAt: 100,
              remote: { uid: "uid", startedAt: 10, createdAt: 10 },
            },
            {
              sessionId: "session-b",
              deckId: "deck-b",
              cardOrderIds: ["b1", "b2", "b3"],
              currentIndex: 1,
              lastStudiedAt: 200,
              remote: { uid: "uid", startedAt: 20, createdAt: 20 },
            },
          ]
        : [];
      const stopInitial = subscribeStudySessions("uid", vi.fn());
      onTestFinished(stopInitial);
      const initial = await currentListener();
      initial.next({
        metadata: { fromCache: true, hasPendingWrites: false },
        docs: expected.map((session) => ({
          id: session.sessionId,
          data: () => ({
            uid: "uid",
            deckId: session.deckId,
            cardOrderIds: session.cardOrderIds,
            currentIndex: session.currentIndex,
            lastStudiedAt: session.lastStudiedAt,
            startedAt: Timestamp.fromMillis(session.remote.startedAt),
            createdAt: Timestamp.fromMillis(session.remote.createdAt),
            updatedAt: Timestamp.fromMillis(300),
            endedAt: null,
            endReason: null,
          }),
        })),
      } as unknown as QuerySnapshot);
      const input = { uid: "uid", period: { start: 0, end: 1000 }, deckId: null, metric: "started" as const };
      const history = vi.fn();
      const historyError = vi.fn();
      // When: Exercise `subscribeStudyHistory` with the prepared inputs.
      onTestFinished(subscribeStudyHistory(input, history, historyError));
      // Then: Verify the expected result in the assertions below.
      expect(history).toHaveBeenLastCalledWith(
        expected.map((session) => ({
          sessionId: session.sessionId,
          deckId: session.deckId,
          startedAt: session.remote.startedAt,
          occurredAt: session.remote.startedAt,
          endedAt: null,
          endReason: null,
          cardCount: session.cardOrderIds.length,
        })),
        true
      );
      // When: Exercise `stopInitial` with the prepared inputs.
      stopInitial();

      const failed = vi.fn();
      const ready = vi.fn();
      onTestFinished(subscribeStudySessions("uid", failed, ready));
      const listener = await currentListener();
      const { result } = renderHook(useRemoteStudySessionsLoading);
      // Then: Verify the expected result in the assertions below.
      expect(result.current).toBe(true);
      const error = new Error("Subscription unavailable");
      // When: Exercise `act` with the prepared inputs.
      act(() => listener.error(error));

      // Then: Verify the expected result in the assertions below.
      expect(result.current).toBe(false);
      expect([getStudySession("deck-a"), getStudySession("deck-b")].filter(Boolean)).toEqual(expected);
      expect(failed).toHaveBeenCalledWith(error);
      expect(historyError).toHaveBeenCalledWith(error);
      expect(ready).not.toHaveBeenCalled();
      const lateHistory = vi.fn();
      const lateError = vi.fn();
      // When: Exercise `subscribeStudyHistory` with the prepared inputs.
      onTestFinished(subscribeStudyHistory(input, lateHistory, lateError));
      // Then: Verify the expected result in the assertions below.
      expect(lateError).toHaveBeenCalledWith(error);
      expect(lateHistory).not.toHaveBeenCalled();
    }
  );
});

const observer = vi.hoisted(() => ({
  current: undefined as { next: (snapshot: QuerySnapshot) => void; error: (error: Error) => void } | undefined,
}));

async function currentListener() {
  await vi.waitFor(() => {
    if (!observer.current) throw new Error("Waiting for subscription");
  });
  if (!observer.current) throw new Error("Missing subscription");
  return observer.current;
}

vi.mock("firebase/firestore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("firebase/firestore")>()),
  updateDoc: vi.fn().mockResolvedValue(undefined),
  writeBatch: () => ({ set: vi.fn(), update: vi.fn(), commit: vi.fn().mockResolvedValue(undefined) }),
  onSnapshot: (
    _query: unknown,
    _options: unknown,
    next: (snapshot: QuerySnapshot) => void,
    error: (error: Error) => void
  ) => {
    const current = { next, error };
    observer.current = current;
    return () => {
      if (observer.current === current) observer.current = undefined;
    };
  },
}));

vi.mock("@/shared/firebase", async () => {
  const { initializeApp } = await import("firebase/app");
  const { getFirestore } = await import("firebase/firestore");
  return {
    db: getFirestore(initializeApp({ projectId: "unit-study-store" }, "unit-study-store")),
    auth: { currentUser: { uid: "uid", isAnonymous: false } },
  };
});

afterAll(() => deleteApp(getApp("unit-study-store")));

const sessionA: StudySession = {
  sessionId: "run-a",
  deckId: "deck-a",
  cardOrderIds: ["a1", "a2", "a3"],
  currentIndex: 1,
  lastStudiedAt: 300,
  remote: { uid: "uid", startedAt: 100, createdAt: 100 },
};
const sessionB: StudySession = {
  sessionId: "run-b",
  deckId: "deck-b",
  cardOrderIds: ["b1", "b2"],
  currentIndex: 0,
  lastStudiedAt: 700,
  remote: { uid: "uid", startedAt: 200, createdAt: 200 },
};
function deliverSessions(sessions: StudySession[], ended: Record<string, "completed" | "abandoned"> = {}) {
  const listener = observer.current;
  if (!listener) throw new Error("Missing study subscription");
  act(() =>
    listener.next({
      metadata: { fromCache: false, hasPendingWrites: false },
      docs: sessions.map((session) => ({
        id: session.sessionId,
        data: () => ({
          uid: session.remote.uid,
          deckId: session.deckId,
          cardOrderIds: session.cardOrderIds,
          currentIndex: session.currentIndex,
          lastStudiedAt: session.lastStudiedAt,
          startedAt: Timestamp.fromMillis(session.remote.startedAt),
          createdAt: Timestamp.fromMillis(session.remote.createdAt ?? session.remote.startedAt),
          updatedAt: Timestamp.fromMillis(1000),
          endedAt: ended[session.sessionId] ? Timestamp.fromMillis(900) : null,
          endReason: ended[session.sessionId] ?? null,
        }),
      })),
    } as unknown as QuerySnapshot)
  );
}
function observeSessions(uid = "uid") {
  const error = vi.fn();
  const ready = vi.fn();
  onTestFinished(subscribeStudySessions(uid, error, ready));
  return { error, ready };
}

describe("Study Session Store subscription contracts", () => {
  beforeEach(() => {
    clearStudySessions();
    replaceAuthSession({ status: "authenticated", uid: "uid", isAnonymous: false, displayName: null });
  });
  afterEach(() => clearStudySessions());

  it("UNIT-STORE-STUDY-01 keeps independently received progress for each Deck", () => {
    // Given: The owner's data contains independent sessions with different order, position, identity, and recency.
    observeSessions();
    // When: The subscription receives both sessions.
    deliverSessions([sessionA, sessionB]);
    // Then: Each Deck exposes its own exact progress and an unknown Deck has none.
    expect(getStudySession("deck-a")).toEqual(sessionA);
    expect(getStudySession("deck-b")).toEqual(sessionB);
    expect(getStudySession("deck-c")).toBeUndefined();
  });

  it("UNIT-STORE-STUDY-02 removes sessions missing from a newer subscription result", () => {
    // Given: The subscription has received distinct progress for A and B.
    observeSessions();
    deliverSessions([sessionA, sessionB]);
    // When: Only B remains in the next complete result.
    deliverSessions([sessionB]);
    // Then: A disappears and all of B's progress remains unchanged.
    expect(getStudySession("deck-a")).toBeUndefined();
    expect(getStudySession("deck-b")).toEqual(sessionB);
  });

  it.each([true, false])(
    "UNIT-STORE-STUDY-03 clears progress and loading while preserving the old backup (populated=%s)",
    (populated) => {
      // Given: A legacy backup exists, and the model is populated and loading or already empty.
      localStorage.setItem(STUDY_STORAGE_KEY, "legacy content");
      if (populated) {
        observeSessions();
        deliverSessions([sessionA, sessionB]);
        observeSessions();
      }
      const { result } = renderHook(useRemoteStudySessionsLoading);
      // When: Clear the session model, including a repeated clear of an empty model.
      act(() => clearStudySessions());
      // Then: No sessions or loading state remain, and the legacy data is unchanged.
      expect(getStudySession("deck-a")).toBeUndefined();
      expect(getStudySession("deck-b")).toBeUndefined();
      expect(result.current).toBe(false);
      expect(localStorage.getItem(STUDY_STORAGE_KEY)).toBe("legacy content");
    }
  );

  it.each([true, false])("UNIT-STORE-STUDY-05 replaces old sessions and ends loading (populated=%s)", (populated) => {
    // Given: A and B were received and the same owner is waiting for another subscription result.
    observeSessions();
    deliverSessions([sessionA, sessionB]);
    observeSessions();
    const changedA = { ...sessionA, currentIndex: 2, lastStudiedAt: 800 };
    const sessionC = { ...sessionB, sessionId: "run-c", deckId: "deck-c" };
    const incoming = populated ? [changedA, sessionC] : [];
    const { result } = renderHook(useRemoteStudySessionsLoading);
    expect(result.current).toBe(true);
    // When: Receive the owner's latest complete result.
    deliverSessions(incoming);
    // Then: Only incoming progress remains, and empty results also finish loading.
    expect(getStudySession("deck-a")).toEqual(populated ? changedA : undefined);
    expect(getStudySession("deck-b")).toBeUndefined();
    expect(getStudySession("deck-c")).toEqual(populated ? sessionC : undefined);
    expect(result.current).toBe(false);
  });

  it.each([true, false])(
    "UNIT-STORE-STUDY-06 finishes same-owner loading without changing unchanged progress (populated=%s)",
    (populated) => {
      // Given: The owner previously received sessions or an empty result.
      observeSessions();
      const previous = populated ? [sessionA, sessionB] : [];
      deliverSessions(previous);
      const { result } = renderHook(useRemoteStudySessionsLoading);
      // When: Resubscribe the same owner and receive the unchanged complete result.
      act(() => {
        observeSessions();
      });
      // Then: Re-subscription retains progress while loading.
      expect(result.current).toBe(true);
      expect(getStudySession("deck-a")).toEqual(populated ? sessionA : undefined);
      expect(getStudySession("deck-b")).toEqual(populated ? sessionB : undefined);
      // When: The unchanged snapshot arrives.
      deliverSessions(previous);
      // Then: Loading ends while all progress values remain unchanged.
      expect(result.current).toBe(false);
      expect(getStudySession("deck-a")).toEqual(populated ? sessionA : undefined);
      expect(getStudySession("deck-b")).toEqual(populated ? sessionB : undefined);
    }
  );

  it.each([
    { owner: "uid", populated: true },
    { owner: "uid", populated: false },
    { owner: "other", populated: true },
    { owner: "other", populated: false },
  ])(
    "UNIT-STORE-STUDY-10 exposes initial loading and isolates $owner (populated=$populated)",
    ({ owner, populated }) => {
      // Given: The original owner has already received A and B and is no longer loading.
      observeSessions();
      deliverSessions([sessionA, sessionB]);
      const { result } = renderHook(useRemoteStudySessionsLoading);
      expect(result.current).toBe(false);
      const incoming = populated ? [{ ...sessionA, remote: { ...sessionA.remote, uid: owner } }] : [];
      // When: Subscribe to the selected owner before its first result arrives.
      act(() => {
        observeSessions(owner);
      });
      // Then: Loading begins, retaining only a matching owner's received progress.
      expect(result.current).toBe(true);
      expect(getStudySession("deck-a")).toEqual(owner === "uid" ? sessionA : undefined);
      expect(getStudySession("deck-b")).toEqual(owner === "uid" ? sessionB : undefined);
      // When: The selected owner's first complete result arrives.
      deliverSessions(incoming);
      // Then: Only that result is visible and even an empty result ends loading.
      expect(result.current).toBe(false);
      expect(getStudySession("deck-a")).toEqual(incoming[0]);
      expect(getStudySession("deck-b")).toBeUndefined();
    }
  );

  it("UNIT-STORE-STUDY-07 waits for a new session notification before exposing its progress", async () => {
    // Given: Only B has a resumable session and the owner is subscribed.
    observeSessions();
    deliverSessions([sessionB]);
    // When: Start A with the chosen Card order before receiving the write's notification.
    const id = await startRemoteStudy({ deckId: "deck-a", cardOrderIds: ["a3", "a1"], uid: "uid", now: 900 });
    // Then: A remains unavailable and B is unchanged.
    expect(getStudySession("deck-a")).toBeUndefined();
    expect(getStudySession("deck-b")).toEqual(sessionB);
    if (!id) throw new Error("A new session was expected");
    const created = {
      ...sessionA,
      sessionId: id,
      cardOrderIds: ["a3", "a1"],
      currentIndex: 0,
      lastStudiedAt: 900,
      remote: { uid: "uid", startedAt: 900, createdAt: 900 },
    };
    // When: Receive the new A and unchanged B.
    deliverSessions([created, sessionB]);
    // Then: A exposes its notified identity, order, first position, and recency exactly once.
    expect(getStudySession("deck-a")).toEqual(created);
    expect(getStudySession("deck-b")).toEqual(sessionB);
  });

  it("UNIT-STORE-STUDY-09 waits for a restarted session before replacing the prior run", async () => {
    // Given: A is in its second Card and B has independent progress.
    observeSessions();
    deliverSessions([sessionA, sessionB]);
    // When: Restart A with a different Card order before its new result arrives.
    const id = await startRemoteStudy({ deckId: "deck-a", cardOrderIds: ["a3", "a1"], uid: "uid", now: 900 });
    // Then: Both previous sessions remain available unchanged.
    expect(getStudySession("deck-a")).toEqual(sessionA);
    expect(getStudySession("deck-b")).toEqual(sessionB);
    if (!id) throw new Error("A restarted session was expected");
    const restarted = {
      ...sessionA,
      sessionId: id,
      cardOrderIds: ["a3", "a1"],
      currentIndex: 0,
      lastStudiedAt: 900,
      remote: { uid: "uid", startedAt: 900, createdAt: 900 },
    };
    // When: Receive the abandoned previous run, restarted A, and unchanged B.
    deliverSessions([sessionA, restarted, sessionB], { [sessionA.sessionId]: "abandoned" });
    // Then: Only the new A is resumable and B retains all its original progress.
    expect(id).not.toBe(sessionA.sessionId);
    expect(getStudySession("deck-a")).toEqual(restarted);
    expect(getStudySession("deck-b")).toEqual(sessionB);
  });

  it.each([
    { id: "UNIT-STORE-STUDY-08", operation: "advance", target: 1 },
    { id: "UNIT-STORE-STUDY-12", operation: "jump", target: 2 },
    { id: "UNIT-STORE-STUDY-13", operation: "touch", target: 0 },
    { id: "UNIT-STORE-STUDY-14", operation: "complete", target: 2 },
    { id: "UNIT-STORE-STUDY-15", operation: "abandon", target: 0 },
  ] as const)("$id applies $operation only after its subscription result", async ({ operation, target }) => {
    // Given: A is at its first Card and B holds distinct independent progress.
    observeSessions();
    const previous = { ...sessionA, currentIndex: 0 };
    deliverSessions([previous, sessionB]);
    const changed = { ...previous, currentIndex: target, lastStudiedAt: 900 };
    // When: Change A through its public operation while withholding the subscription notification.
    if (operation === "advance" || operation === "jump") await setStudySessionIndex("deck-a", target);
    else if (operation === "touch") await touchStudySession("deck-a");
    else if (operation === "complete") await writeStudySessionPosition({ ...previous, lastStudiedAt: 900 }, 3);
    else await abandonStudySession("deck-a");
    // Then: Previously received A and B are unchanged before the notification.
    expect(getStudySession("deck-a")).toEqual(previous);
    expect(getStudySession("deck-b")).toEqual(sessionB);
    // When: Receive A's notified progress or end state, together with unchanged B.
    const end = operation === "complete" ? "completed" : operation === "abandon" ? "abandoned" : null;
    deliverSessions([changed, sessionB], end ? { [changed.sessionId]: end } : {});
    // Then: A reflects that result while B retains its identity, order, position, and recency.
    expect(getStudySession("deck-a")).toEqual(end ? undefined : changed);
    expect(getStudySession("deck-b")).toEqual(sessionB);
  });
});
