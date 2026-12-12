import "@/test/mockFirestorePersistence";
vi.mock("@/entities/auth/@x/study-session", () => ({ getAuthUid: () => mocks.uid }));
import { restoreStudySession } from "@/test/utils/entityFixtures";
import { setStudySessionIndex } from "@/entities/study-session";
import * as studySessions from "@/entities/study-session";
import * as studyPersistence from "./actions/saveStudyOperation";
import type { Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import type { Preferences } from "@/entities/preference";
import { clearStudySessions, getStudySession, touchStudySession } from "@/entities/study-session";
import { startStudy } from "@/test/utils/entityFixtures";

import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { actAsync } from "@/test/act";
import { createDeck, createPreferences } from "@/test/factories";

const mocks = vi.hoisted(() => ({
  uid: "user-1",
  preferences: null as Preferences | null,
  cards: [] as Card[],
  deck: undefined as Deck | undefined,
  persistOperation: vi.fn(),
  onSwipeFeedback: vi.fn(),
  showToast: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("react-router-dom", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/entities/auth", () => ({ useAuth: () => ({ uid: mocks.uid }), getAuthUid: () => mocks.uid }));
vi.mock("@/entities/preference", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/preference")>()),
  getPreferences: () => mocks.preferences,
  usePreferences: () => {
    if (mocks.preferences == null) throw new Error("Preferences not initialized");
    return mocks.preferences;
  },
}));
vi.mock("@/entities/card", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/card")>()),
  useCardsByDeckId: () => ({ cards: mocks.cards, tags: [] }),
  useHasCards: () => mocks.cards.length > 0,
  getCards: () => mocks.cards,
}));
vi.mock("@/entities/deck", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/deck")>()),
  useDeck: () => mocks.deck,
}));

vi.mock("@/shared/ui/toast", () => ({ showToast: mocks.showToast }));
vi.mock("../lib/showSwipeFeedback", () => ({ showSwipeFeedback: mocks.onSwipeFeedback }));
import { useStudySessionPageModel } from "./useStudySessionPageModel";

const deckId = "deck-1";
const cards: Card[] = ["card-1", "card-2"].map((id) => ({
  id,
  deckId,
  uid: "user-1",
  frontText: id,
  backText: `${id}-back`,
  tags: [],
  uniqueKey: id,
  createdAt: 0,
  updatedAt: 0,
  fsrs: null,
  deletedAt: null,
}));

describe("Study Page model [PLAYWRIGHT-STUDY-SESSION-24] [STUDY-ACTIONS-01] [STUDY-SESSION-03] [STUDY-SESSION-04] [STUDY-SESSION-05] [STUDY-SESSION-06] [STUDY-ACTIONS-05 PLAYWRIGHT-STUDY-SESSION-27 PLAYWRIGHT-STUDY-SESSION-27 PLAYWRIGHT-STUDY-SESSION-31 PLAYWRIGHT-STUDY-SESSION-32 PLAYWRIGHT-STUDY-SESSION-28 PLAYWRIGHT-STUDY-SESSION-38 PLAYWRIGHT-STUDY-SESSION-29] [PLAYWRIGHT-STUDY-SESSION-07] [PLAYWRIGHT-STUDY-SESSION-62]", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    mocks.uid = "user-1";
    clearStudySessions();
    localStorage.clear();
    vi.clearAllMocks();
    mocks.persistOperation.mockResolvedValue(undefined);
    mocks.cards = cards;
    mocks.deck = createDeck({ id: deckId, category: "raw" });
    mocks.preferences = createPreferences({
      cardInterval: 1,
      defaultAutoPlay: false,
      showSwipeFeedback: true,
      cardSwipeRight: "RateGood",
    });
    startStudy(deckId, cards, { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("coordinates display state, persistence, and session progression", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // Then: Verify the expected result in the assertions below.
    expect(result.current.query).toMatchObject({
      status: "studying",
      session: { currentIndex: 0, cardCount: 2 },
      card: { frontText: "card-1" },
      showCardDetails: true,
      showPlaybackControls: true,
      playbackControlsAvailable: true,
    });

    // When: Exercise `act` with the prepared inputs.
    act(() => result.current.toggleBackText());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.showBackText).toBe(true);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());

    // Then: Verify the expected result in the assertions below.
    await waitFor(() =>
      expect(result.current.query).toMatchObject({ status: "studying", card: { frontText: "card-2" } })
    );
    expect(result.current.pageState.showBackText).toBe(false);
    expect(mocks.onSwipeFeedback).toHaveBeenCalledExactlyOnceWith("cardSwipeRight");
    expect(mocks.persistOperation).toHaveBeenCalledWith("user-1", expect.objectContaining({ cardId: "card-1" }));
  });

  it("preserves the session while the Card cache is empty", () => {
    // Given: Prepare `session` and any shared test state below.
    mocks.cards = [];
    const session = getStudySession(deckId);
    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // Then: Verify the expected result in the assertions below.
    expect(result.current.query.status).toBe("preparing");
    expect(getStudySession(deckId)).toEqual(session);
  });

  it("reports persisted control visibility and playback availability", () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.preferences = createPreferences({
      cardInterval: 0,
      controls: {
        showCardDetails: false,
        showSwipeButtonList: false,
        showPlaybackControls: false,
        showBackTextSwipeOverlays: true,
      },
    });

    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    // Then: Verify the expected result in the assertions below.
    expect(result.current.query).toMatchObject({
      showSwipeButtonList: false,
      showPlaybackControls: false,
      showBackTextSwipeOverlays: true,
      showCardDetails: false,
      playbackControlsAvailable: false,
    });
  });

  it("reports invalid when no active session exists", async () => {
    // Given: Use this case's inputs and any shared test setup.
    clearStudySessions();
    mocks.cards = [];

    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    // Then: Verify the expected result in the assertions below.
    expect(result.current.query.status).toBe("invalid");
    await waitFor(() => expect(getStudySession(deckId)).toBeUndefined());
  });

  it("advances the session while autoplay is enabled", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.useFakeTimers();
    mocks.preferences = createPreferences({ cardInterval: 1, defaultAutoPlay: true });
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    act(() => result.current.toggleBackText());

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    // Then: Verify the expected result in the assertions below.
    expect(result.current.query).toMatchObject({
      status: "studying",
      card: { frontText: "card-2" },
    });
  });

  it("does not advance a restarted session with an old autoplay timer", () => {
    // Given: Prepare `previousSessionId` and any shared test state below.
    vi.useFakeTimers();
    mocks.preferences = createPreferences({ cardInterval: 1, defaultAutoPlay: true });
    renderHook(() => useStudySessionPageModel(deckId));
    const previousSessionId = getStudySession(deckId)?.sessionId;

    // When: Exercise `act` with the prepared inputs.
    act(() => vi.advanceTimersByTime(500));
    act(() => startStudy(deckId, cards, { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid));
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.sessionId).not.toBe(previousSessionId);
    expect(getStudySession(deckId)?.currentIndex).toBe(0);

    // When: Exercise `act` with the prepared inputs.
    act(() => vi.advanceTimersByTime(500));

    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
  });

  it("preserves resumable progress when the current Card is absent from a partial cache", () => {
    // Given: Prepare `session` and any shared test state below.
    mocks.cards = cards.slice(1);
    const session = getStudySession(deckId);
    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    // Then: Verify the expected result in the assertions below.
    expect(result.current.query.status).toBe("invalid");
    expect(getStudySession(deckId)).toEqual(session);
  });

  it("keeps the current Card and releases the lock when saving fails", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.persistOperation.mockRejectedValueOnce(new Error("write failed"));
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
    expect(result.current.pageState.swipePending).toBe(false);
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
  });

  it("does not complete the final Card when saving fails", async () => {
    // Given: Use this case's inputs and any shared test setup.
    await setStudySessionIndex(deckId, 1);
    mocks.persistOperation.mockRejectedValueOnce(new Error("write failed"));
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
    expect(result.current.pageState.completion).toBeUndefined();
  });

  it("waits for server acknowledgement before the next swipe", async () => {
    // Given: Prepare `request` and any shared test state below.
    const request = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(request.promise);
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(mocks.persistOperation).toHaveBeenCalledOnce();
    expect(result.current.pageState.swipePending).toBe(true);
    expect(result.current.pageState.completion).toBeUndefined();
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      request.resolve();
      await request.promise;
    });
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.swipePending).toBe(false);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.completion).toEqual({ cardCount: 2 });
  });

  it("suppresses delayed swipe feedback after leaving the Page", async () => {
    // Given: Prepare `request` and any shared test state below.
    const request = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(request.promise);
    const { result, unmount } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
    // When: Exercise `unmount` with the prepared inputs.
    unmount();
    await actAsync(async () => {
      request.resolve();
      await request.promise;
    });
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
  });

  it("serializes controller movement behind the pending answer", async () => {
    // Given: Prepare `request` and any shared test state below.
    const request = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(request.promise);
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    act(() => {
      void result.current.swipeRight();
    });
    act(() => {
      void result.current.changeIndex(1);
    });
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      request.resolve();
      await request.promise;
    });

    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
    expect(mocks.onSwipeFeedback).toHaveBeenCalledOnce();
  });

  it.each([true, false])(
    "renders the subscribed state while a final answer awaits acknowledgement (saved: %s)",
    async (saved) => {
      // Given: Prepare `previous`, `request` and any shared test state below.
      await setStudySessionIndex(deckId, 1);
      const previous = getStudySession(deckId);
      if (!previous) throw new Error("Expected final Card");
      const request = Promise.withResolvers<void>();
      mocks.persistOperation.mockReturnValueOnce(request.promise);
      const { result } = renderHook(() => useStudySessionPageModel(deckId));
      await actAsync(async () => result.current.swipeRight());
      // When: Exercise `act` with the prepared inputs.
      act(() => clearStudySessions());
      // Then: Verify the expected result in the assertions below.
      expect(result.current.query.status).toBe("invalid");
      expect(result.current.pageState).toMatchObject({ swipePending: true, completion: undefined });
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        if (saved) request.resolve();
        else {
          request.reject(new Error("permission-denied"));
        }
        await request.promise.catch(() => undefined);
      });
      // Then: Verify the expected result in the assertions below.
      expect(result.current.pageState.swipePending).toBe(false);
      expect(result.current.pageState.completion).toEqual(saved ? { cardCount: 2 } : undefined);
      expect(result.current.query.status).toBe("invalid");
      expect(mocks.navigate).not.toHaveBeenCalled();
      // When: Exercise `act` with the prepared inputs.
      if (!saved) {
        act(() => restoreStudySession(previous));
        await actAsync(async () => result.current.swipeRight());
      }
      // Then: Verify the expected result in the assertions below.
      expect(result.current.pageState.completion).toEqual({ cardCount: 2 });
    }
  );

  it.each(["answer", "index", "abandon"] as const)(
    "unlocks a rejected %s without waiting for a rollback snapshot",
    async (operation) => {
      // Given: Prepare `previous`, `request` and any shared test state below.
      const previous = getStudySession(deckId);
      if (!previous) throw new Error("Expected active session");
      const request = Promise.withResolvers<void>();
      if (operation === "answer") mocks.persistOperation.mockReturnValueOnce(request.promise);
      if (operation === "index")
        vi.spyOn(studySessions, "setStudySessionIndex").mockImplementationOnce(async () => {
          await request.promise;
          return true;
        });
      if (operation === "abandon") {
        mocks.preferences = createPreferences({ cardSwipeRight: "GoBack" });
        vi.spyOn(studySessions, "abandonStudySession").mockReturnValueOnce(request.promise);
      }
      const { result } = renderHook(() => useStudySessionPageModel(deckId));
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        if (operation === "index") result.current.changeIndex(1);
        else result.current.swipeRight();
        await Promise.resolve();
      });
      act(() => {
        if (operation === "abandon") clearStudySessions();
        else restoreStudySession({ ...previous, currentIndex: 1 });
      });
      await actAsync(async () => {
        request.reject(new Error("permission-denied"));
        await request.promise.catch(() => undefined);
      });
      // Then: Verify the expected result in the assertions below.
      expect(result.current.pageState.swipePending).toBe(false);
      expect(mocks.navigate).not.toHaveBeenCalled();
      expect(result.current.query.status).toBe(operation === "abandon" ? "invalid" : "studying");
      // When: Exercise `act` with the prepared inputs.
      act(() => restoreStudySession(previous));
      // Then: Verify the expected result in the assertions below.
      expect(result.current.pageState.swipePending).toBe(false);
      expect(result.current.query).toMatchObject({ status: "studying", session: { currentIndex: 0 } });
      mocks.preferences = createPreferences({ cardSwipeRight: "RateGood" });
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => result.current.swipeRight());
      // Then: Verify the expected result in the assertions below.
      expect(result.current.query).toMatchObject({ session: { currentIndex: 1 } });
    }
  );

  it("completes an anonymous save without a snapshot and permits a new save", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.spyOn(studyPersistence, "saveStudyOperation").mockImplementationOnce(async (_operation, session) => {
      await Promise.resolve();
      return { session: { ...session, currentIndex: 1 }, endReason: null };
    });
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.swipePending).toBe(false);
    expect(result.current.pageState.swipePending).toBe(false);
    expect(result.current.query).toMatchObject({ status: "studying", session: { currentIndex: 0 } });
    const retry = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(retry.promise);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.swipePending).toBe(true);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      retry.resolve();
      await retry.promise;
    });
    // Then: Verify the expected result in the assertions below.
    expect(result.current.query).toMatchObject({ session: { currentIndex: 1 } });
  });

  it("does not complete a final Card when the active session is replaced during the write", async () => {
    // Given: Prepare `request` and any shared test state below.
    clearStudySessions();
    startStudy(deckId, cards.slice(0, 1), { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid);
    mocks.cards = cards.slice(0, 1);
    const request = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(request.promise);
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    act(() => {
      void result.current.swipeRight();
    });
    act(() => startStudy(deckId, cards.slice(0, 1), { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      request.resolve();
      await request.promise;
    });

    // Then: Verify the expected result in the assertions below.
    expect(result.current.query.status).toBe("studying");
    expect(getStudySession(deckId)).toBeDefined();
  });

  it("advances after a timestamp-only session touch during the write", async () => {
    // Given: Prepare `request` and any shared test state below.
    vi.spyOn(Date, "now").mockReturnValue(946_684_800_000);
    const request = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(request.promise);
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    act(() => {
      void result.current.swipeRight();
    });
    vi.mocked(Date.now).mockReturnValue(946_684_800_100);
    void touchStudySession(deckId);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      request.resolve();
      await request.promise;
    });

    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
    expect(mocks.onSwipeFeedback).toHaveBeenCalledExactlyOnceWith("cardSwipeRight");
  });

  it("handles DoNothing and GoBack without writing progress", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.preferences = createPreferences({
      showSwipeFeedback: true,
      cardSwipeDown: "DoNothing",
      cardSwipeLeft: "GoBack",
    });
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeDown());
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)).toBeDefined();
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeLeft());

    // Then: Verify the expected result in the assertions below.
    expect(mocks.persistOperation).not.toHaveBeenCalled();
    expect(getStudySession(deckId)).toBeUndefined();
    expect(mocks.onSwipeFeedback).toHaveBeenCalledExactlyOnceWith("cardSwipeLeft");
    expect(mocks.navigate).toHaveBeenCalledWith("/", { replace: true });
  });

  it("does not show swipe feedback when the preference is disabled", async () => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.preferences = createPreferences({
      showSwipeFeedback: false,
      cardSwipeRight: "RateGood",
    });
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());

    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
  });

  it.each([1, 0])("ignores backward slider movement at index %s without saving or hiding the answer", async (index) => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.preferences = createPreferences({ cardSwipeLeft: "DoNothing", showSwipeFeedback: true });
    void setStudySessionIndex(deckId, index);
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.toggleBackText());
    const session = getStudySession(deckId);

    await actAsync(async () => result.current.swipeLeft());
    await actAsync(async () => result.current.changeIndex(0));

    // Then: Verify the expected result in the assertions below.
    expect(result.current.query.status).toBe("studying");
    expect(getStudySession(deckId)).toEqual(session);
    expect(result.current.pageState.showBackText).toBe(true);
    expect(result.current.pageState.completion).toBeUndefined();
    expect(mocks.persistOperation).not.toHaveBeenCalled();
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
  });

  it("completes after the final Card is persisted and preserves the session Card count", async () => {
    // Given: Use this case's inputs and any shared test setup.
    void setStudySessionIndex(deckId, 1);
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    if (result.current.query.status !== "studying") throw new Error("Expected an active Study state");
    const { swipeRight } = result.current;
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => swipeRight());

    // Then: Verify the expected result in the assertions below.
    expect(mocks.persistOperation).toHaveBeenCalledOnce();
    expect(getStudySession(deckId)).toBeUndefined();
    expect(result.current.pageState.completion).toEqual({ cardCount: 2 });
  });

  it("shows a restored final Card instead of completion after a cloud rejection", async () => {
    // Given: Prepare `previous` and any shared test state below.
    void setStudySessionIndex(deckId, 1);
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    const previous = getStudySession(deckId);
    if (!previous) throw new Error("Expected the final Card");
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.completion).toEqual({ cardCount: 2 });
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => restoreStudySession(previous));
    // Then: Verify the expected result in the assertions below.
    expect(result.current.query).toMatchObject({ status: "studying", card: { frontText: "card-2" } });
    expect(result.current.pageState.completion).toBeUndefined();
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.completion).toEqual({ cardCount: 2 });
  });

  it("allows an explicit retry after Firestore rolls back a failed final Card save", async () => {
    // Given: Prepare `previous` and any shared test state below.
    void setStudySessionIndex(deckId, 1);
    const previous = getStudySession(deckId);
    if (!previous) throw new Error("Expected the final Card");
    mocks.persistOperation.mockRejectedValueOnce(new Error("write failed"));
    const { result } = renderHook(() => useStudySessionPageModel(deckId));

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.completion).toBeUndefined();

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => restoreStudySession(previous));
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.completion).toBeUndefined();
    expect(result.current.pageState.swipePending).toBe(false);

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.completion).toEqual({ cardCount: 2 });
  });

  it("reads the current Cards and action mapping when a previously bound callback is used", async () => {
    // Given: Prepare `swipe` and any shared test state below.
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    const swipe = result.current.swipeRight;
    mocks.preferences = createPreferences({ cardSwipeRight: "DoNothing" });
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => swipe());
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
    mocks.preferences = createPreferences({ cardSwipeRight: "RateGood" });
    mocks.cards = [];
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => swipe());
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
    expect(mocks.persistOperation).not.toHaveBeenCalled();
    mocks.cards = cards;
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => swipe());
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
  });

  it("keeps the save lock across same-Deck reentry until acknowledgement", async () => {
    // Given: Prepare `request` and any shared test state below.
    const request = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(request.promise);
    // When: Exercise `renderHook` with the prepared inputs.
    const { result: firstResult, unmount: unmountFirst } = renderHook(() => useStudySessionPageModel(deckId));
    await actAsync(async () => firstResult.current.swipeRight());
    unmountFirst();
    const { result: nextResult } = renderHook(() => useStudySessionPageModel(deckId));
    // Then: Verify the expected result in the assertions below.
    expect(nextResult.current.pageState.swipePending).toBe(true);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => nextResult.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(mocks.persistOperation).toHaveBeenCalledOnce();
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      request.resolve();
      await request.promise;
    });
    // Then: Verify the expected result in the assertions below.
    expect(nextResult.current.pageState.swipePending).toBe(false);
    expect(nextResult.current.pageState.completion).toBeUndefined();
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => nextResult.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(nextResult.current.pageState.completion).toEqual({ cardCount: 2 });
  });

  it.each(["same Deck", "other Deck", "other UID"])(
    "starts %s with fresh presentation on the first render",
    async (destination) => {
      // Given: Use this case's inputs and any shared test setup.
      void setStudySessionIndex(deckId, 1);
      const { result: firstResult, unmount: unmountFirst } = renderHook(() => useStudySessionPageModel(deckId));
      await actAsync(async () => firstResult.current.swipeRight());
      // When: Exercise `act` with the prepared inputs.
      act(firstResult.current.openHelp);
      act(firstResult.current.toggleAutoPlay);
      // Then: Verify the expected result in the assertions below.
      expect(firstResult.current.pageState.completion).toEqual({ cardCount: 2 });
      const nextDeckId = destination === "other Deck" ? "deck-2" : deckId;
      if (destination === "other UID") mocks.uid = "user-2";
      // When: Exercise `act` with the prepared inputs.
      act(() => startStudy(nextDeckId, cards, { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid));
      const presentations: unknown[] = [];
      const { result: nextResult } = renderHook(() => {
        const model = useStudySessionPageModel(nextDeckId);
        presentations.push(model.pageState);
        return model;
      });
      // Then: Verify the expected result in the assertions below.
      expect(presentations[0]).toEqual({
        completion: undefined,
        showBackText: false,
        helpOpen: false,
        autoPlay: false,
        swipePending: false,
      });
      // When: Exercise `act` with the prepared inputs.
      act(nextResult.current.openHelp);
      // The previous visit's delayed cleanup cannot reset the newly entered Page.
      unmountFirst();
      // Then: Verify the expected result in the assertions below.
      expect(nextResult.current.pageState.helpOpen).toBe(true);
      expect(nextResult.current.pageState.completion).toBeUndefined();
    }
  );

  it("hides old completion before effects when the mounted Page changes UID", async () => {
    // Given: Prepare `presentations` and any shared test state below.
    void setStudySessionIndex(deckId, 1);
    const presentations: unknown[] = [];
    const { result, rerender } = renderHook(() => {
      const model = useStudySessionPageModel(deckId);
      presentations.push(model.pageState);
      return model;
    });
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => result.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.pageState.completion).toEqual({ cardCount: 2 });
    mocks.uid = "user-2";
    mocks.preferences = createPreferences({ defaultAutoPlay: true });
    presentations.length = 0;
    // When: Exercise `rerender` with the prepared inputs.
    rerender();
    // Then: Verify the expected result in the assertions below.
    expect(presentations[0]).toMatchObject({ completion: undefined, autoPlay: true, helpOpen: false });
    expect(result.current.pageState.completion).toBeUndefined();
  });

  it("ignores an old server acknowledgement after entering another Deck", async () => {
    // Given: Prepare `request` and any shared test state below.
    void setStudySessionIndex(deckId, 1);
    const request = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(request.promise);
    const { result: firstResult, unmount: unmountFirst } = renderHook(() => useStudySessionPageModel(deckId));

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => firstResult.current.swipeRight());
    // Then: Verify the expected result in the assertions below.
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
    // When: Exercise `unmountFirst` with the prepared inputs.
    unmountFirst();

    startStudy("deck-2", cards, { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid);
    const { result: nextResult } = renderHook(() => useStudySessionPageModel("deck-2"));
    act(nextResult.current.openHelp);

    await actAsync(async () => {
      request.resolve();
      await request.promise;
    });

    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)).toBeUndefined();
    expect(nextResult.current.query).toMatchObject({ session: { currentIndex: 0 } });
    expect(nextResult.current.pageState).toMatchObject({ completion: undefined, helpOpen: true });
    expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
  });

  it("pauses only the timer during Help and respects explicit playback stop", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.useFakeTimers();
    mocks.preferences = createPreferences({ cardInterval: 1, defaultAutoPlay: true });
    const { result } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    act(result.current.openHelp);
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
    expect(result.current.pageState.autoPlay).toBe(true);
    // When: Exercise `act` with the prepared inputs.
    act(result.current.closeHelp);
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
    // When: Exercise `act` with the prepared inputs.
    act(result.current.toggleAutoPlay);
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
    // When: Exercise `act` with the prepared inputs.
    act(result.current.toggleAutoPlay);
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
  });

  it("cancels the departed visit's timer before continuing the same Deck", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.useFakeTimers();
    mocks.preferences = createPreferences({ cardInterval: 1, defaultAutoPlay: true });
    const { unmount: unmountFirst } = renderHook(() => useStudySessionPageModel(deckId));
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    unmountFirst();
    renderHook(() => useStudySessionPageModel(deckId));
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(0);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    // Then: Verify the expected result in the assertions below.
    expect(getStudySession(deckId)?.currentIndex).toBe(1);
  });

  it.each(["rating", "skip", "move", "automatic move", "abandon"] as const)(
    "PLAYWRIGHT-STUDY-SESSION-27 blocks a %s after returning to a session with a pending save",
    async (operation) => {
      // Given: A rating save stays pending after the visit leaves and returns to the same session.
      if (operation === "automatic move") vi.useFakeTimers();
      mocks.preferences = createPreferences({
        cardInterval: 1,
        defaultAutoPlay: operation === "automatic move",
        showSwipeFeedback: true,
        cardSwipeRight: "RateGood",
        cardSwipeLeft: "GoBack",
      });
      const request = Promise.withResolvers<void>();
      mocks.persistOperation.mockReturnValueOnce(request.promise);
      const moveIndex = vi.spyOn(studySessions, "setStudySessionIndex");
      const abandon = vi.spyOn(studySessions, "abandonStudySession");
      const { result: firstResult, unmount: unmountFirst } = renderHook(() => useStudySessionPageModel(deckId));
      await actAsync(async () => firstResult.current.swipeRight());
      unmountFirst();
      const { result } = renderHook(() => useStudySessionPageModel(deckId));
      expect(result.current.pageState.swipePending).toBe(true);

      // When: The returning visit tries another write for the same session.
      await actAsync(async () => {
        if (operation === "rating") result.current.swipeRight();
        if (operation === "skip") result.current.skip();
        if (operation === "move") result.current.changeIndex(1);
        if (operation === "abandon") result.current.swipeLeft();
        if (operation === "automatic move") await vi.advanceTimersByTimeAsync(2000);
        await Promise.resolve();
      });

      // Then: Only the original save runs and the session keeps its position.
      expect(mocks.persistOperation).toHaveBeenCalledOnce();
      expect(moveIndex).not.toHaveBeenCalled();
      expect(abandon).not.toHaveBeenCalled();
      expect(getStudySession(deckId)?.currentIndex).toBe(0);
      expect(result.current.pageState.swipePending).toBe(true);
      expect(mocks.navigate).not.toHaveBeenCalled();

      // When: The original save is acknowledged.
      await actAsync(async () => {
        request.resolve();
        await request.promise;
      });

      // Then: The session unlocks at the saved position.
      expect(result.current.pageState.swipePending).toBe(false);
      expect(result.current.query).toMatchObject({ status: "studying", session: { currentIndex: 1 } });
    }
  );

  it.each([
    { outcome: "resolves", savedIndex: 1, result: { completion: { cardCount: 2 }, currentIndex: undefined } },
    { outcome: "rejects", savedIndex: 0, result: { completion: undefined, currentIndex: 1 } },
  ] as const)(
    "PLAYWRIGHT-STUDY-SESSION-27 PLAYWRIGHT-STUDY-SESSION-38 keeps tracking an answer whose save $outcome after a local snapshot advances the Card",
    async ({ outcome, savedIndex, result: expected }) => {
      // Given: An answer save is pending and a local snapshot already shows the next Card.
      const previous = getStudySession(deckId);
      if (!previous) throw new Error("Expected active session");
      const request = Promise.withResolvers<void>();
      mocks.persistOperation.mockReturnValueOnce(request.promise);
      const { result } = renderHook(() => useStudySessionPageModel(deckId));
      await actAsync(async () => result.current.swipeRight());
      act(() => restoreStudySession({ ...previous, currentIndex: 1 }));
      expect(result.current.query).toMatchObject({ status: "studying", card: { frontText: "card-2" } });

      // When: The advanced Card is rated before the save settles.
      await actAsync(async () => result.current.swipeRight());

      // Then: The pending operation still blocks the session without completing it.
      expect(mocks.persistOperation).toHaveBeenCalledOnce();
      expect(result.current.pageState).toMatchObject({ swipePending: true, completion: undefined });

      // When: The original save settles, and a rejected save's rollback snapshot arrives.
      await actAsync(async () => {
        if (outcome === "resolves") request.resolve();
        else request.reject(new Error("permission-denied"));
        await request.promise.catch(() => undefined);
      });
      act(() => {
        if (outcome === "rejects") restoreStudySession(previous);
      });

      // Then: The session unlocks at the saved Card without completing.
      expect(result.current.pageState).toMatchObject({ swipePending: false, completion: undefined });
      expect(result.current.query).toMatchObject({ session: { currentIndex: savedIndex } });

      // When: The available Card is rated.
      await actAsync(async () => result.current.swipeRight());

      // Then: The next save is accepted.
      expect(mocks.persistOperation).toHaveBeenCalledTimes(2);
      expect({
        completion: result.current.pageState.completion,
        currentIndex: getStudySession(deckId)?.currentIndex,
      }).toEqual(expected);
    }
  );

  it.each(
    (["answer", "index", "abandon"] as const).flatMap((operation) =>
      (["resolves", "rejects"] as const).map((outcome) => ({ operation, outcome }))
    )
  )(
    "PLAYWRIGHT-STUDY-SESSION-62 ignores a replaced run's $operation that $outcome in the same visit",
    async ({ operation, outcome }) => {
      // Given: An operation is pending in a mounted visit.
      const request = Promise.withResolvers<void>();
      if (operation === "answer") mocks.persistOperation.mockReturnValueOnce(request.promise);
      if (operation === "index")
        vi.spyOn(studySessions, "setStudySessionIndex").mockImplementationOnce(async () => {
          await request.promise;
          return true;
        });
      if (operation === "abandon") {
        mocks.preferences = createPreferences({ cardSwipeRight: "GoBack" });
        vi.spyOn(studySessions, "abandonStudySession").mockReturnValueOnce(request.promise);
      }
      const { result } = renderHook(() => useStudySessionPageModel(deckId));
      await actAsync(async () => {
        if (operation === "index") result.current.changeIndex(1);
        else result.current.swipeRight();
      });
      act(() => startStudy(deckId, cards, { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid));
      act(result.current.toggleBackText);
      expect(result.current.pageState.swipePending).toBe(false);

      // When: The older run settles after the replacement becomes active.
      await actAsync(async () => {
        if (outcome === "resolves") request.resolve();
        else request.reject(new Error("write failed"));
        await request.promise.catch(() => undefined);
      });

      // Then: Its result preserves the replacement's presentation and emits no stale result.
      expect(result.current.query).toMatchObject({ session: { currentIndex: 0 } });
      expect(result.current.pageState).toMatchObject({
        swipePending: false,
        completion: undefined,
        showBackText: true,
      });
      expect(mocks.showToast).not.toHaveBeenCalled();
      expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
      expect(mocks.navigate).not.toHaveBeenCalled();

      // When: The replacement run is rated.
      mocks.preferences = createPreferences({ cardSwipeRight: "RateGood" });
      await actAsync(async () => result.current.swipeRight());

      // Then: Its save can advance its own Card.
      expect(result.current.query).toMatchObject({ session: { currentIndex: 1 } });
    }
  );

  it.each(["resolves", "rejects"] as const)(
    "PLAYWRIGHT-STUDY-SESSION-62 ignores a final answer that %s after its replacement also ends",
    async (outcome) => {
      // Given: A final answer is pending when a replacement run appears in the same visit.
      await setStudySessionIndex(deckId, 1);
      const request = Promise.withResolvers<void>();
      mocks.persistOperation.mockReturnValueOnce(request.promise);
      const { result } = renderHook(() => useStudySessionPageModel(deckId));
      await actAsync(async () => result.current.swipeRight());
      act(() => startStudy(deckId, cards, { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid));
      expect(result.current.query).toMatchObject({ session: { currentIndex: 0 } });

      // When: The replacement ends before the first save settles.
      act(() => clearStudySessions());

      // Then: The visit does not resume waiting for the earlier run.
      expect(result.current.pageState.swipePending).toBe(false);

      // When: The original save settles.
      await actAsync(async () => {
        if (outcome === "resolves") request.resolve();
        else request.reject(new Error("write failed"));
        await request.promise.catch(() => undefined);
      });

      // Then: Neither a success nor an error from the previous run reaches this visit.
      expect(result.current.pageState.completion).toBeUndefined();
      expect(mocks.showToast).not.toHaveBeenCalled();
      expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
      expect(mocks.navigate).not.toHaveBeenCalled();
    }
  );

  // Session B may replace the current run or belong to a different Deck or account.
  async function openSessionBWhileAPending(destination: "same Deck" | "other Deck" | "other UID") {
    const requestA = Promise.withResolvers<void>();
    const requestB = Promise.withResolvers<void>();
    mocks.persistOperation.mockReturnValueOnce(requestA.promise).mockReturnValueOnce(requestB.promise);
    const { result: visitA, unmount: leaveA } = renderHook(() => useStudySessionPageModel(deckId));
    await actAsync(async () => visitA.current.swipeRight());
    leaveA();
    if (destination === "other UID") mocks.uid = "user-2";
    const nextDeckId = destination === "same Deck" ? deckId : "deck-2";
    act(() => startStudy(nextDeckId, cards, { shuffled: false, maxNumberOfCardsToLearn: 0 }, mocks.uid));
    const { result: visitB, unmount: leaveB } = renderHook(() => useStudySessionPageModel(nextDeckId));
    expect(visitB.current.pageState.swipePending).toBe(false);
    return {
      visitB,
      leaveB,
      settleA: (outcome: "resolves" | "rejects") =>
        actAsync(async () => {
          if (outcome === "resolves") requestA.resolve();
          else requestA.reject(new Error("write failed"));
          await requestA.promise.catch(() => undefined);
        }),
      resolveB: () =>
        actAsync(async () => {
          requestB.resolve();
          await requestB.promise;
        }),
    };
  }

  const overlappingSessions = (["other Deck", "other UID"] as const).flatMap((destination) =>
    (["resolves", "rejects"] as const).map((outcomeA) => ({ destination, outcomeA }))
  );

  it.each([
    ...overlappingSessions,
    ...(["resolves", "rejects"] as const).map((outcomeA) => ({ destination: "same Deck" as const, outcomeA })),
  ])(
    "PLAYWRIGHT-STUDY-SESSION-62 keeps session B in $destination locked when pending A $outcomeA first",
    async ({ destination, outcomeA }) => {
      // Given: The helper leaves session A pending and opens session B.
      const { visitB, settleA, resolveB } = await openSessionBWhileAPending(destination);

      // When: Session B is rated while A is pending.
      await actAsync(async () => visitB.current.swipeRight());

      // Then: B starts its own save and locks itself.
      expect(mocks.persistOperation).toHaveBeenCalledTimes(2);
      expect(mocks.persistOperation).toHaveBeenLastCalledWith(mocks.uid, expect.objectContaining({ cardId: "card-1" }));
      expect(visitB.current.pageState.swipePending).toBe(true);

      // When: A settles while B is pending, and B is rated again.
      await settleA(outcomeA);
      await actAsync(async () => visitB.current.swipeRight());

      // Then: B stays locked, and A changes nothing on B's screen.
      expect(mocks.persistOperation).toHaveBeenCalledTimes(2);
      expect(visitB.current.pageState).toMatchObject({ swipePending: true, completion: undefined });
      expect(visitB.current.query).toMatchObject({ session: { currentIndex: 0 } });
      expect(mocks.onSwipeFeedback).not.toHaveBeenCalled();
      expect(mocks.showToast).not.toHaveBeenCalled();
      expect(mocks.navigate).not.toHaveBeenCalled();

      // When: B's save is acknowledged.
      await resolveB();

      // Then: B unlocks and shows its next Card with its own feedback.
      expect(visitB.current.pageState.swipePending).toBe(false);
      expect(visitB.current.query).toMatchObject({ card: { frontText: "card-2" } });
      expect(mocks.onSwipeFeedback).toHaveBeenCalledExactlyOnceWith("cardSwipeRight");
    }
  );

  it.each(overlappingSessions)(
    "PLAYWRIGHT-STUDY-SESSION-62 keeps session A locked after session B in $destination settles first, then A $outcomeA",
    async ({ destination, outcomeA }) => {
      // Given: The helper leaves session A pending and opens session B.
      const { visitB, leaveB, settleA, resolveB } = await openSessionBWhileAPending(destination);

      // When: Session B is rated and acknowledged while A is pending.
      await actAsync(async () => visitB.current.swipeRight());
      await resolveB();

      // Then: B unlocks and shows its next Card with its own feedback.
      expect(mocks.persistOperation).toHaveBeenCalledTimes(2);
      expect(visitB.current.pageState.swipePending).toBe(false);
      expect(visitB.current.query).toMatchObject({ card: { frontText: "card-2" } });
      expect(mocks.onSwipeFeedback).toHaveBeenCalledExactlyOnceWith("cardSwipeRight");

      // When: The user returns to session A and rates it again.
      leaveB();
      mocks.uid = "user-1";
      const { result: returnA } = renderHook(() => useStudySessionPageModel(deckId));
      await actAsync(async () => returnA.current.swipeRight());

      // Then: A is still locked by its first save.
      expect(mocks.persistOperation).toHaveBeenCalledTimes(2);
      expect(returnA.current.pageState.swipePending).toBe(true);

      // When: A settles.
      await settleA(outcomeA);

      // Then: A unlocks at its saved position without feedback or navigation for the departed visit.
      expect(returnA.current.pageState).toMatchObject({ swipePending: false, completion: undefined });
      expect(returnA.current.query).toMatchObject({
        session: { currentIndex: outcomeA === "resolves" ? 1 : 0 },
      });
      expect(mocks.onSwipeFeedback).toHaveBeenCalledOnce();
      expect(mocks.navigate).not.toHaveBeenCalled();
    }
  );
});

vi.mock("@/pages/study-session/model/actions/saveStudyOperation", async () => {
  const { applyStudySessionResult } = await import("@/test/utils/entityFixtures");
  const { planStudySessionChange } = await import("@/entities/study-session");
  return {
    saveStudyOperation: async (
      operation: import("./studyOperation").StudyOperation,
      session: import("@/entities/study-session").StudySession
    ) => {
      await Promise.resolve(
        mocks.persistOperation(operation.uid, {
          fsrs: operation.fsrs,
          cardId: operation.cardId,
          answeredAt: operation.answeredAt,
        })
      );
      const result = planStudySessionChange(session, { type: "ADVANCE" });
      if (result === undefined) throw new Error("Expected an accepted session change");
      applyStudySessionResult({ ...result.session, lastStudiedAt: operation.answeredAt }, result.endReason);
      return result;
    },
  };
});
