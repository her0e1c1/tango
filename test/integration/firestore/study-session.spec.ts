import { getStudyFilter } from "@/entities/deck";
import "@/test/initializeTestFirestore";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteApp, getApps } from "firebase/app";
import {
  collection,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getDocFromCache,
  getDocs,
  query,
  setDoc,
  serverTimestamp,
  Timestamp,
  updateDoc,
  waitForPendingWrites,
  where,
} from "firebase/firestore";
import { replaceAuthSession } from "@/entities/auth";
import { cardStore } from "@/entities/card/model/store";
import { deckStore } from "@/entities/deck/model/store";
import { preferencesStore } from "@/entities/preference/model/store";
import {
  abandonStudySession,
  clearStudySessions,
  getStudySession,
  writeStudySessionPosition,
  setStudySessionIndex,
  startStudy,
  subscribeStudySessions,
  touchStudySession,
} from "@/entities/study-session";
import { studySessionStore } from "@/entities/study-session/model/store";
import { saveStudyOperation } from "@/pages/study-session/model/actions/saveStudyOperation";
import type { StudySession } from "@/entities/study-session/model/types";
import { startStudySession } from "@/pages/study-session-start/model/actions/startStudySession";
import { createCard, createDeck, createPreferences } from "@/test/factories";
import { adminDb, testDb } from "@/test/initializeTestFirestore";

vi.mock("@/shared/firebase", async () => ({
  db: (await import("@/test/initializeTestFirestore")).testDb,
  auth: { currentUser: { uid: "uid" } },
}));

const preferences = { shuffled: false, maxNumberOfCardsToLearn: 0 };
const cards = ["first", "second", "third"].map((id, numberOfSeen) => ({ id, numberOfSeen, difficulty: 5 }));
const waitForCloud = (assertion: () => void | Promise<void>) => vi.waitFor(assertion, { timeout: 10_000 });
const readSession = (sessionId: string) => getDoc(doc(testDb, "studySession", sessionId));

function skipOperation(session: StudySession) {
  const cardId = session.cardOrderIds[session.currentIndex];
  if (cardId === undefined) throw new Error("Expected an active Card");
  return {
    id: crypto.randomUUID(),
    uid: session.remote.uid,
    deckId: session.deckId,
    sessionId: session.sessionId,
    cardId,
    currentIndex: session.currentIndex,
    cardCount: session.cardOrderIds.length,
    answeredAt: Date.now(),
  };
}

describe("StudySession cloud lifecycle [STUDY-SESSION-01] [STUDY-SESSION-03] [STUDY-SESSION-04]", () => {
  let stop: (() => void) | undefined;
  let deckId: string;

  beforeEach(() => {
    // Given: Reset session state and authenticate the owner with one Deck, three Cards and fixed preferences.
    clearStudySessions();
    cardStore.setState({ cardsById: {} });
    deckStore.setState({ remoteDecks: [] });
    preferencesStore.setState({ preferences: createPreferences({ study: preferences }) });
    replaceAuthSession({ status: "authenticated", uid: "uid", isAnonymous: false, displayName: null });
    deckId = crypto.randomUUID();
    deckStore.setState({ remoteDecks: [createDeck({ id: deckId, uid: "uid" })] });
    cardStore.setState({
      cardsById: Object.fromEntries(cards.map(({ id }) => [id, createCard({ id, deckId, uid: "uid" })])),
    });
  });
  afterEach(async () => {
    stop?.();
    stop = undefined;
    await disableNetwork(testDb);
    await enableNetwork(testDb);
    await waitForPendingWrites(testDb);
    clearStudySessions();
    cardStore.setState({ cardsById: {} });
    deckStore.setState({ remoteDecks: [] });
    vi.restoreAllMocks();
  });
  afterAll(async () => {
    await Promise.all(getApps().map(deleteApp));
  });

  async function startRemote(): Promise<StudySession> {
    const previousId = getStudySession(deckId)?.sessionId;
    const sessionId = await startStudy({ deckId, cardOrderIds: cards.map(({ id }) => id), uid: "uid" });
    if (typeof sessionId !== "string") throw new Error("Expected a saved study session");
    await vi.waitUntil(() => {
      const session = getStudySession(deckId);
      return session !== undefined && (previousId === undefined || session.sessionId !== previousId);
    });
    const session = getStudySession(deckId);
    if (session === undefined) throw new Error("Expected a session");
    return session;
  }

  // @case FIRESTORE-STUDY-SESSION-01 study-session 1 batch normal
  it("[FIRESTORE-STUDY-SESSION-01] restores saved order and cursor after resubscribing", async () => {
    // Given: The authenticated owner has a Deck and three ordered Cards from the shared setup.
    const onError = vi.fn();
    // When: Subscribe, start a new session and advance to its second Card.
    stop = subscribeStudySessions("uid", onError);
    const started = await startRemote();
    await setStudySessionIndex(deckId, 1);
    await waitForPendingWrites(testDb);
    // Then: The server document records the selected order and second position with valid lifecycle timestamps.
    expect((await readSession(started.sessionId)).data()).toEqual({
      uid: "uid",
      deckId,
      cardOrderIds: ["first", "second", "third"],
      currentIndex: 1,
      startedAt: Timestamp.fromMillis(started.remote.startedAt),
      endedAt: null,
      endReason: null,
      createdAt: expect.any(Timestamp),
      updatedAt: expect.any(Timestamp),
      lastStudiedAt: expect.any(Number),
    });
    // When: Stop and resume the subscription.
    stop();
    clearStudySessions();
    stop = subscribeStudySessions("uid", onError);
    // Then: The same order and current position return.
    await waitForCloud(() =>
      expect(getStudySession(deckId)).toMatchObject({
        sessionId: started.sessionId,
        cardOrderIds: cards.map(({ id }) => id),
        currentIndex: 1,
      })
    );
    expect(getStudySession(deckId)?.lastStudiedAt).toBeGreaterThan(0);
    expect(onError).not.toHaveBeenCalled();
  });

  // @case FIRESTORE-STUDY-SESSION-02 study-session 2 batch normal
  // | Point in time | Old session | New session |
  // | --- | --- | --- |
  // | Unsubscribed | Index 1, no end time or reason | Absent |
  // | Restarted | Index 1, abandoned with end time | Distinct ID, three ordered cards, index 0, open |
  it("[FIRESTORE-STUDY-SESSION-02] abandons the previous session only on explicit restart", async () => {
    // Given: The subscribed owner has advanced an open session to its second Card.
    stop = subscribeStudySessions("uid", vi.fn());
    const previous = await startRemote();
    await setStudySessionIndex(deckId, 1);
    await waitForPendingWrites(testDb);
    // When: Stop the subscription.
    stop();
    // Then: The existing session stays open at index one and no new session is created.
    expect((await readSession(previous.sessionId)).data()).toMatchObject({
      currentIndex: 1,
      endedAt: null,
      endReason: null,
    });
    const documents = await getDocs(query(collection(testDb, "studySession"), where("uid", "==", "uid")));
    expect(documents.docs.filter((item) => item.data().deckId === deckId).map(({ id }) => id)).toEqual([
      previous.sessionId,
    ]);
    // When: Resume the subscription and explicitly start a new session for the same Deck.
    stop = subscribeStudySessions("uid", vi.fn());
    const next = await startRemote();
    await waitForPendingWrites(testDb);
    // Then: The previous session is abandoned at index one and a distinct open session starts at index zero.
    expect((await readSession(previous.sessionId)).data()).toMatchObject({
      currentIndex: 1,
      endReason: "abandoned",
      endedAt: expect.any(Timestamp),
    });
    expect((await readSession(next.sessionId)).data()).toMatchObject({
      cardOrderIds: ["first", "second", "third"],
      currentIndex: 0,
      endedAt: null,
      endReason: null,
    });
    expect(next.sessionId).not.toBe(previous.sessionId);
  });

  // @case FIRESTORE-STUDY-SESSION-03 study-session 3 write normal
  it("[FIRESTORE-STUDY-SESSION-03] completes the final Card once and preserves lifecycle metadata", async () => {
    // Given: The session is at the final card.
    stop = subscribeStudySessions("uid", vi.fn());
    const started = await startRemote();
    await waitForPendingWrites(testDb);
    const original = (await readSession(started.sessionId)).data();
    await setStudySessionIndex(deckId, 2);
    // Given: Confirm the prepared session is on its final Card.
    await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(2));
    const final = getStudySession(deckId);
    if (final === undefined) throw new Error("Expected the final Card");
    const operation = skipOperation(final);
    // When: Submit the final Card operation inside the following assertion.
    // Then: Complete this session without changing its original lifecycle timestamps.
    expect((await saveStudyOperation(operation, final)).endReason).toBe("completed");
    await waitForPendingWrites(testDb);
    const completed = (await readSession(started.sessionId)).data();
    expect(completed).toMatchObject({
      currentIndex: 2,
      endReason: "completed",
      endedAt: expect.any(Timestamp),
      createdAt: original?.createdAt,
      startedAt: original?.startedAt,
    });
    await waitForCloud(() => expect(getStudySession(deckId)).toBeUndefined());
    // When: Retry the already applied final Card operation.
    // Then: Reject the stale operation and preserve the completed document.
    await expect(saveStudyOperation(operation, final)).rejects.toThrow("Study session does not match");
    await waitForPendingWrites(testDb);
    expect(getStudySession(deckId)).toBeUndefined();
    expect((await readSession(started.sessionId)).data()).toEqual(completed);
  });

  // @case FIRESTORE-STUDY-SESSION-04 study-session 4 batch normal
  it("[FIRESTORE-STUDY-SESSION-04] syncs offline progress and abandonment without duplicating the session", async () => {
    // Given: An existing subscribed session is loaded before its Firestore connection is disabled.
    stop = subscribeStudySessions("uid", vi.fn());
    const session = await startRemote();
    await disableNetwork(testDb);
    let settled = false;
    // When: Advance to the second Card while offline.
    const progress = setStudySessionIndex(deckId, 1).then((value) => {
      settled = true;
      return value;
    });
    // Then: The local subscription advances to index one while the save remains pending.
    await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(1));
    expect(settled).toBe(false);
    // When: Reconnect the Firestore client.
    await enableNetwork(testDb);
    // Then: The pending position save succeeds.
    expect(await progress).toBe(true);
    // When: Disconnect again and abandon the session.
    await disableNetwork(testDb);
    const abandoned = abandonStudySession(deckId);
    // Then: The local subscription removes the abandoned run from active study.
    await waitForCloud(() => expect(getStudySession(deckId)).toBeUndefined());
    // When: Stop the subscription before reconnecting.
    stop();
    // Then: The SDK cache retains index one and the abandoned state.
    expect((await getDocFromCache(doc(testDb, "studySession", session.sessionId))).data()).toMatchObject({
      currentIndex: 1,
      endReason: "abandoned",
    });
    // When: Clear the in-memory sessions and reconnect to finish the pending abandonment.
    clearStudySessions();
    await enableNetwork(testDb);
    await waitForPendingWrites(testDb);
    await abandoned;
    // Then: The server contains exactly the same session at index one with an abandoned end reason.
    expect((await readSession(session.sessionId)).data()).toMatchObject({ currentIndex: 1, endReason: "abandoned" });
    const documents = await getDocs(query(collection(testDb, "studySession"), where("uid", "==", "uid")));
    expect(documents.docs.filter((item) => item.data().deckId === deckId).map(({ id }) => id)).toEqual([
      session.sessionId,
    ]);
  });

  // @case FIRESTORE-STUDY-SESSION-05 study-session 5 batch normal
  it("[FIRESTORE-STUDY-SESSION-05] restarts offline while another Deck has pending writes", async () => {
    // Given: Two Decks have distinct Card orders and the selected Deck has a saved session at index one.
    stop = subscribeStudySessions("uid", vi.fn());
    const deck = createDeck({ id: deckId, uid: "uid" });
    const otherDeck = createDeck({ id: crypto.randomUUID(), uid: "uid" });
    const otherCards = cards.map((card) =>
      createCard({ ...card, uid: "uid", id: `other-${card.id}`, deckId: otherDeck.id })
    );
    deckStore.setState({ remoteDecks: [deck, otherDeck] });

    cardStore.setState({
      cardsById: Object.fromEntries(
        [...cards.map((card) => createCard({ ...card, uid: "uid", deckId })), ...otherCards].map((card) => [
          card.id,
          card,
        ])
      ),
    });

    expect(await startStudySession(deck.id, getStudyFilter(deck))).toEqual(expect.any(String));
    await waitForCloud(() => expect(getStudySession(deckId)).toBeDefined());

    await setStudySessionIndex(deckId, 1);

    await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(1));
    await waitForPendingWrites(testDb);

    const previous = getStudySession(deckId);
    // Given: Stop the subscription, disconnect, and discard the in-memory sessions.
    stop();
    await disableNetwork(testDb);
    clearStudySessions();
    // Given: Confirm no session remains in memory before restoring the cached run.
    expect(getStudySession(deckId)).toBeUndefined();
    // Given: Resume the subscription while offline to reload the selected Deck from the SDK cache.
    stop = subscribeStudySessions("uid", vi.fn());
    // Given: Confirm its previous position has been restored.
    await vi.waitFor(() => expect(getStudySession(deckId)?.currentIndex).toBe(previous?.currentIndex));
    // Given: Start a session for the other Deck while its server write remains pending.
    const otherSave = startStudy({ deckId: otherDeck.id, cardOrderIds: otherCards.map(({ id }) => id), uid: "uid" });
    // Given: Confirm the other Deck has its independent Card order in the local subscription.
    await waitForCloud(() =>
      expect(getStudySession(otherDeck.id)?.cardOrderIds).toEqual(otherCards.map(({ id }) => id))
    );
    let settled = false;
    // When: Restart the selected Deck while both Decks are offline.
    const restart = startStudySession(deck.id, getStudyFilter(deck)).then((value) => {
      settled = true;
      return value;
    });
    // Then: A distinct session becomes locally available at index zero while its save stays pending.
    await waitForCloud(() => expect(getStudySession(deckId)?.sessionId).not.toBe(previous?.sessionId));
    expect(settled).toBe(false);
    const restarted = getStudySession(deckId);

    expect(restarted?.sessionId).not.toBe(previous?.sessionId);
    expect(restarted?.currentIndex).toBe(0);
    // When: Reconnect and wait for both Decks' pending writes to finish.
    await enableNetwork(testDb);
    await waitForPendingWrites(testDb);
    await otherSave;
    // Then: The restart succeeds, the new run remains open, and the previous run is abandoned.
    expect(await restart).toBe(restarted?.sessionId);
    expect((await readSession(restarted?.sessionId ?? "missing")).data()?.endReason).toBeNull();
    expect((await readSession(previous?.sessionId ?? "missing")).data()?.endReason).toBe("abandoned");
  });

  // @case FIRESTORE-STUDY-SESSION-06 study-session 6 read error
  it("[FIRESTORE-STUDY-SESSION-06] ignores malformed documents without blocking study", async () => {
    // Given: Valid and malformed sessions coexist.
    stop = subscribeStudySessions("uid", vi.fn());
    const valid = await startRemote();
    await waitForPendingWrites(testDb);
    // Seed without the Rules, which reject the malformed document.
    await setDoc(doc(adminDb, "studySession", crypto.randomUUID()), {
      uid: "uid",
      answers: [],
      updatedAt: serverTimestamp(),
    });
    stop();
    clearStudySessions();
    const onError = vi.fn();
    // When: Subscribe again with a valid run and a malformed document present.
    stop = subscribeStudySessions("uid", onError);
    // Then: Only valid sessions become available for study.
    await waitForCloud(() => expect(getStudySession(deckId)?.sessionId).toBe(valid.sessionId));
    // When: Start a new session while the malformed document remains stored.
    const next = await startRemote();
    await waitForPendingWrites(testDb);
    // Then: The new valid session is saved without reporting a subscription error.
    expect((await readSession(next.sessionId)).data()?.endReason).toBeNull();
    expect(onError).not.toHaveBeenCalled();
  });

  // @case FIRESTORE-STUDY-SESSION-07 study-session 7 write normal
  it("[FIRESTORE-STUDY-SESSION-07] advances one Card without applying an old interaction twice", async () => {
    // Given: A previous interaction refers to an older position.
    stop = subscribeStudySessions("uid", vi.fn());
    const started = await startRemote();
    const operation = skipOperation(started);
    // When: Submit the prepared skip operation inside the following assertion.
    // Then: Advance exactly one Card and preserve the saved session lifecycle.
    expect((await saveStudyOperation(operation, started)).session.currentIndex).toBe(1);
    await waitForPendingWrites(testDb);
    await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(1));
    const advanced = (await readSession(started.sessionId)).data();
    expect(advanced).toMatchObject({
      cardOrderIds: ["first", "second", "third"],
      currentIndex: 1,
      startedAt: Timestamp.fromMillis(started.remote.startedAt),
      endedAt: null,
      endReason: null,
    });
    // When: Submit the same operation with its stale session again.
    // Then: Reject the duplicate interaction and leave progress unchanged.
    await expect(saveStudyOperation(operation, started)).rejects.toThrow("Study session does not match");
    await waitForPendingWrites(testDb);
    expect(getStudySession(deckId)).toMatchObject({ sessionId: started.sessionId, currentIndex: 1 });
    expect((await readSession(started.sessionId)).data()).toEqual(advanced);
  });

  // @case FIRESTORE-STUDY-SESSION-08 study-session 8 write normal
  it("[FIRESTORE-STUDY-SESSION-08] refreshes recency without changing the saved run", async () => {
    // Given: An open run has a saved position.
    stop = subscribeStudySessions("uid", vi.fn());
    const started = await startRemote();
    await setStudySessionIndex(deckId, 1);
    await waitForPendingWrites(testDb);
    const original = (await readSession(started.sessionId)).data();
    const touchedAt = Date.now() + 1000;
    const clock = vi.spyOn(Date, "now").mockReturnValue(touchedAt);
    try {
      // When: Resume study.
      await touchStudySession(deckId);
    } finally {
      clock.mockRestore();
    }
    await waitForPendingWrites(testDb);
    // Then: Change only recency and updatedAt in the saved session.
    expect((await readSession(started.sessionId)).data()).toEqual({
      ...original,
      lastStudiedAt: touchedAt,
      updatedAt: expect.any(Timestamp),
    });
    // When: Stop, clear in-memory sessions, and resume the subscription.
    stop();
    clearStudySessions();
    stop = subscribeStudySessions("uid", vi.fn());
    // Then: The same session, Card order, and position are restored with the refreshed recency.
    await waitForCloud(() =>
      expect(getStudySession(deckId)).toMatchObject({
        sessionId: started.sessionId,
        cardOrderIds: ["first", "second", "third"],
        currentIndex: 1,
        lastStudiedAt: touchedAt,
      })
    );
  });

  // @case FIRESTORE-STUDY-SESSION-49 study-session 49 write normal
  it("[FIRESTORE-STUDY-SESSION-49] studies, restores and ends a Deck whose ID is also a built-in object property name", async () => {
    // Given: The Deck's ID is "constructor", and the subscribed owner has no run of it.
    deckId = "constructor";
    stop = subscribeStudySessions("uid", vi.fn());
    expect(getStudySession(deckId)).toBeUndefined();
    // When: Start a run, advance to its second Card, and resume the subscription.
    const started = await startRemote();
    await setStudySessionIndex(deckId, 1);
    await waitForPendingWrites(testDb);
    stop();
    clearStudySessions();
    stop = subscribeStudySessions("uid", vi.fn());
    // Then: The same run, Card order and position return for that Deck.
    await waitForCloud(() =>
      expect(getStudySession("constructor")).toMatchObject({
        sessionId: started.sessionId,
        deckId: "constructor",
        cardOrderIds: ["first", "second", "third"],
        currentIndex: 1,
      })
    );
    // When: Abandon the run.
    await abandonStudySession(deckId);
    await waitForPendingWrites(testDb);
    // Then: The Deck has no run again, and the saved run is marked as abandoned.
    await waitForCloud(() => expect(getStudySession("constructor")).toBeUndefined());
    expect((await readSession(started.sessionId)).data()).toMatchObject({ currentIndex: 1, endReason: "abandoned" });
  });

  // @case FIRESTORE-STUDY-SESSION-09 study-session 9 read normal
  // | Session | Deck | Start and creation | Last studied | Position | State |
  // | --- | --- | --- | --- | --- | --- |
  // | Earlier | Selected | 1000 | 3000 | 1 | Open |
  // | Later | Selected | 2000 | 2000 | 2 | Open |
  // | Other | Other | 1000 | 3000 | 1 | Open |
  it("[FIRESTORE-STUDY-SESSION-09] restores the newest run per Deck despite updates to older runs", async () => {
    // Given: An older run has been updated more recently than the newest run.
    const olderId = crypto.randomUUID();
    const latestId = crypto.randomUUID();
    const otherId = crypto.randomUUID();
    const otherDeckId = crypto.randomUUID();
    const older = {
      uid: "uid",
      deckId,
      cardOrderIds: ["first", "second", "third"],
      currentIndex: 1,
      startedAt: Timestamp.fromMillis(1000),
      createdAt: Timestamp.fromMillis(1000),
      updatedAt: serverTimestamp(),
      lastStudiedAt: 3000,
      endedAt: null,
      endReason: null,
    };
    await setDoc(doc(testDb, "studySession", olderId), older);
    await setDoc(doc(testDb, "studySession", latestId), {
      ...older,
      currentIndex: 2,
      startedAt: Timestamp.fromMillis(2000),
      createdAt: Timestamp.fromMillis(2000),
      updatedAt: serverTimestamp(),
      lastStudiedAt: 2000,
    });
    await setDoc(doc(testDb, "studySession", otherId), { ...older, deckId: otherDeckId });
    // When: Receive all sessions.
    stop = subscribeStudySessions("uid", vi.fn());
    // Then: The most recently created session wins independently per deck.
    await waitForCloud(() => {
      expect(getStudySession(deckId)).toMatchObject({ sessionId: latestId, currentIndex: 2 });
      expect(getStudySession(otherDeckId)).toMatchObject({ sessionId: otherId, currentIndex: 1 });
    });
  });

  // @case FIRESTORE-STUDY-SESSION-10 study-session 10 read normal
  // @title Keep older open sessions inactive after the latest run completes or is abandoned
  // | Final action | Reason |
  // | --- | --- |
  // | Finish last card | completed |
  // | Stop explicitly | abandoned |
  it.each(["completed", "abandoned"] as const)(
    "[FIRESTORE-STUDY-SESSION-10] does not restore an older run after the latest run is %s",
    async (endReason) => {
      // Given: The newest session is at its final Card and an older open run also exists.
      stop = subscribeStudySessions("uid", vi.fn());
      const started = await startRemote();
      await setStudySessionIndex(deckId, 2);
      await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(2));
      await waitForPendingWrites(testDb);
      const previousId = crypto.randomUUID();
      await setDoc(doc(testDb, "studySession", previousId), {
        ...(await readSession(started.sessionId)).data(),
        currentIndex: 0,
        startedAt: Timestamp.fromMillis(1000),
        createdAt: Timestamp.fromMillis(1000),
        updatedAt: serverTimestamp(),
        lastStudiedAt: 1000,
      });
      const final = getStudySession(deckId);
      if (final === undefined) throw new Error("Expected the latest session");
      expect(final.sessionId).toBe(started.sessionId);
      // When: Complete or abandon the latest run.
      const result = await (endReason === "completed"
        ? saveStudyOperation(skipOperation(final), final)
        : abandonStudySession(deckId));
      // Then: Persist its terminal state and remove it from active sessions.
      expect(result?.endReason).toBe(endReason === "completed" ? "completed" : undefined);
      await waitForPendingWrites(testDb);
      const ended = (await readSession(started.sessionId)).data();
      expect(ended).toMatchObject({ endReason, endedAt: expect.any(Timestamp) });
      // A delayed progress write must not reopen the ended run or revive an older one.
      // When: Deliver a delayed position write for the ended run.
      await writeStudySessionPosition(final, final.currentIndex);
      await waitForPendingWrites(testDb);
      // Then: Preserve the terminal state and leave the older run untouched.
      expect((await readSession(started.sessionId)).data()).toMatchObject({
        endReason,
        endedAt: ended?.endedAt,
      });
      expect((await readSession(previousId)).data()?.endReason).toBeNull();
      // When: Clear local sessions and resubscribe to the saved runs.
      stop();
      clearStudySessions();
      const onReady = vi.fn();
      stop = subscribeStudySessions("uid", vi.fn(), onReady);
      // Then: Do not restore either the ended latest run or its older predecessor.
      await waitForCloud(() => expect(onReady).toHaveBeenCalled());
      expect(getStudySession(deckId)).toBeUndefined();
    }
  );

  // @case FIRESTORE-STUDY-SESSION-11 study-session 11 read normal
  it("[FIRESTORE-STUDY-SESSION-11] reflects saved progress through the existing subscription", async () => {
    // Given: The current session is subscribed.
    stop = subscribeStudySessions("uid", vi.fn());
    const started = await startRemote();
    await waitForPendingWrites(testDb);
    const updatedAt = Timestamp.now();
    // When: Save progress.
    await updateDoc(doc(testDb, "studySession", started.sessionId), {
      currentIndex: 1,
      lastStudiedAt: updatedAt.toMillis(),
      updatedAt: serverTimestamp(),
    });
    // Then: The existing subscription receives the new position.
    await waitForCloud(() =>
      expect(getStudySession(deckId)).toMatchObject({
        sessionId: started.sessionId,
        cardOrderIds: ["first", "second", "third"],
        currentIndex: 1,
        lastStudiedAt: updatedAt.toMillis(),
      })
    );
  });

  // @case FIRESTORE-STUDY-SESSION-12 study-session 12 read normal
  // @title Remove completed and abandoned resume targets without changing another Deck
  // | End reason | Selected deck | Other deck |
  // | --- | --- | --- |
  // | completed | No resume target | Same open session at 0 |
  // | abandoned | No resume target | Same open session at 0 |
  it.each(["completed", "abandoned"] as const)(
    "[FIRESTORE-STUDY-SESSION-12] removes a saved %s run without changing another Deck",
    async (endReason) => {
      // Given: Two decks have independent sessions.
      stop = subscribeStudySessions("uid", vi.fn());
      const started = await startRemote();
      await setStudySessionIndex(deckId, 2);
      await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(2));
      const otherDeckId = crypto.randomUUID();
      await startStudy({ deckId: otherDeckId, cardOrderIds: ["other-card"], uid: "uid" });
      await waitForCloud(() => expect(getStudySession(otherDeckId)).toBeDefined());
      const other = getStudySession(otherDeckId);
      if (other === undefined) throw new Error("Expected another Deck session");
      await waitForPendingWrites(testDb);
      const endedAt = Timestamp.now();
      // When: Receive the remote completion or abandonment of this session.
      await updateDoc(doc(testDb, "studySession", started.sessionId), {
        endReason,
        endedAt,
        updatedAt: serverTimestamp(),
      });
      // Then: Remove only the ended session and preserve the other Deck's session.
      await waitForCloud(() => {
        expect(getStudySession(deckId)).toBeUndefined();
        expect(getStudySession(otherDeckId)).toMatchObject({ sessionId: other.sessionId, currentIndex: 0 });
      });
      expect((await readSession(started.sessionId)).data()).toMatchObject({ currentIndex: 2, endReason, endedAt });
      expect((await readSession(other.sessionId)).data()).toMatchObject({ currentIndex: 0, endReason: null });
    }
  );

  // @case FIRESTORE-STUDY-SESSION-13 study-session 13 batch normal
  it("[FIRESTORE-STUDY-SESSION-13] syncs offline completion without duplicating or restoring the run", async () => {
    // Given: An existing session has reached its final Card before the client disconnects.
    stop = subscribeStudySessions("uid", vi.fn());
    const started = await startRemote();
    await setStudySessionIndex(deckId, 2);
    await disableNetwork(testDb);
    // Given: Confirm the final Card is active in the offline subscription.
    await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(2));
    const final = getStudySession(deckId);
    if (final === undefined) throw new Error("Expected the final Card");
    let settled = false;
    // When: Complete the final Card while offline.
    const completion = saveStudyOperation(skipOperation(final), final).then((value) => {
      settled = true;
      return value;
    });
    // Then: The local run disappears from active study and the SDK cache records completion while saving stays pending.
    await waitForCloud(() => expect(getStudySession(deckId)).toBeUndefined());
    expect(settled).toBe(false);
    expect((await getDocFromCache(doc(testDb, "studySession", started.sessionId))).data()).toMatchObject({
      currentIndex: 2,
      endReason: "completed",
      endedAt: expect.any(Timestamp),
    });
    // When: Stop the subscription, clear in-memory sessions, and reconnect to finish saving.
    stop();
    clearStudySessions();
    await enableNetwork(testDb);
    await waitForPendingWrites(testDb);
    // Then: The server contains one completed session and the pending completion succeeds.
    expect((await readSession(started.sessionId)).data()).toMatchObject({
      currentIndex: 2,
      endReason: "completed",
      endedAt: expect.any(Timestamp),
    });
    expect((await completion).endReason).toBe("completed");
    const documents = await getDocs(query(collection(testDb, "studySession"), where("uid", "==", "uid")));
    expect(documents.docs.filter((item) => item.data().deckId === deckId).map(({ id }) => id)).toEqual([
      started.sessionId,
    ]);
    const onReady = vi.fn();
    // When: Subscribe again to the synchronized sessions.
    stop = subscribeStudySessions("uid", vi.fn(), onReady);
    // Then: The completed session is not restored as an active run.
    await waitForCloud(() => expect(onReady).toHaveBeenCalled());
    expect(getStudySession(deckId)).toBeUndefined();
  });

  // @case FIRESTORE-STUDY-SESSION-14 study-session 14 write normal
  // @title Reject an empty new session while preserving absent or existing progress
  // | Prior session | Persisted state |
  // | --- | --- |
  // | None | No sessions |
  // | Existing | One open session at 1 |
  it.each([false, true])(
    "[FIRESTORE-STUDY-SESSION-14] leaves saved sessions unchanged when starting with no Cards (existing: %s)",
    async (hasPrevious) => {
      // Given: The new Card order is empty. Independent cases have no prior session or an existing open session at position 1.
      stop = subscribeStudySessions("uid", vi.fn());
      const previous = hasPrevious ? await startRemote() : undefined;
      if (previous) {
        await setStudySessionIndex(deckId, 1);
        await vi.waitUntil(() => getStudySession(deckId)?.currentIndex === 1);
      }
      await waitForPendingWrites(testDb);
      const original = previous ? (await readSession(previous.sessionId)).data() : undefined;
      // When: Attempt to start a session with an empty Card selection.
      // Then: Return no session and leave the existing documents and visible session unchanged.
      expect(await startStudy({ deckId, cardOrderIds: [], uid: "uid" })).toBeUndefined();
      await waitForPendingWrites(testDb);
      const documents = await getDocs(query(collection(testDb, "studySession"), where("uid", "==", "uid")));
      expect(documents.docs.filter((item) => item.data().deckId === deckId).map(({ id }) => id)).toEqual(
        previous ? [previous.sessionId] : []
      );
      expect(previous ? (await readSession(previous.sessionId)).data() : undefined).toEqual(original);
      const previousSession = expect.objectContaining({ sessionId: previous?.sessionId, currentIndex: 1 });
      expect(getStudySession(deckId)).toEqual(previous ? previousSession : undefined);
    }
  );

  // @case FIRESTORE-STUDY-SESSION-15 study-session 15 write error
  // @title Reject duplicate or empty Card IDs without replacing the saved run
  it.each([["first", "first"], [""]])(
    "[FIRESTORE-STUDY-SESSION-15] rejects invalid card order %j without replacing the run",
    async (...cardOrderIds) => {
      // Given: An existing run has a valid order. Invalid replacement orders are [first, first] and [an empty string].
      stop = subscribeStudySessions("uid", vi.fn());
      const started = await startRemote();
      await waitForPendingWrites(testDb);
      const original = (await readSession(started.sessionId)).data();
      // When: Start a new session using the duplicate-ID order or the order containing an empty Card ID.
      // Then: Reject the invalid order without replacing or changing the saved run.
      await expect(startStudy({ deckId, cardOrderIds, uid: "uid" })).rejects.toThrow();
      await waitForPendingWrites(testDb);
      const documents = await getDocs(
        query(collection(testDb, "studySession"), where("uid", "==", "uid"), where("deckId", "==", deckId))
      );
      expect(documents.docs.map(({ id }) => id)).toEqual([started.sessionId]);
      expect((await readSession(started.sessionId)).data()).toEqual(original);
      expect(getStudySession(deckId)).toEqual(started);
    }
  );

  // @case FIRESTORE-STUDY-SESSION-16 study-session 16 write error
  // @title Reject start, position, answer, abandonment, and touch operations after the owner changes
  it.each(["start", "index", "save", "abandon", "touch"] as const)(
    "[FIRESTORE-STUDY-SESSION-16] rejects %s after the owner changes",
    async (operation) => {
      // Given: A session owned by uid is saved. Independent attempts cover start, index, save, abandon, and touch.
      stop = subscribeStudySessions("uid", vi.fn());
      const started = await startRemote();
      await waitForPendingWrites(testDb);
      const original = (await readSession(started.sessionId)).data();
      // Given: Switch to a different authenticated owner before attempting the operation.
      replaceAuthSession({ status: "authenticated", uid: "other", isAnonymous: false, displayName: null });
      // When: Attempt to start a new session for uid, move its existing session to index 1, save its current skip operation, abandon it, or update its last-study time after authentication changes to other.
      // Then: Reject the owner mismatch and preserve all saved and visible session data.
      await expect(
        (() => {
          switch (operation) {
            case "start":
              return startStudy({ deckId, cardOrderIds: ["first"], uid: "uid" });
            case "index":
              return setStudySessionIndex(deckId, 1);
            case "save":
              return saveStudyOperation(skipOperation(started), started);
            case "abandon":
              return abandonStudySession(deckId);
            case "touch":
              return touchStudySession(deckId);
          }
        })()
      ).rejects.toThrow(operation === "save" ? "Study user changed" : "Study session owner changed");
      await waitForPendingWrites(testDb);
      const documents = await getDocs(
        query(collection(testDb, "studySession"), where("uid", "==", "uid"), where("deckId", "==", deckId))
      );
      expect(documents.docs.map(({ id }) => id)).toEqual([started.sessionId]);
      expect((await readSession(started.sessionId)).data()).toEqual(original);
      expect(getStudySession(deckId)).toEqual(started);
    }
  );

  // @case FIRESTORE-STUDY-SESSION-18 study-session 18 batch normal
  // @title Restart offline without overwriting a run that another device completed
  it("[FIRESTORE-STUDY-SESSION-18] restarts offline without abandoning a run another device completed", async () => {
    // Given: The owner has a saved open session at index one.
    stop = subscribeStudySessions("uid", vi.fn());
    const previous = await startRemote();
    await setStudySessionIndex(deckId, 1);
    await waitForPendingWrites(testDb);
    // Given: This device goes offline while another device completes the session at 2000.
    await disableNetwork(testDb);
    await updateDoc(doc(adminDb, "studySession", previous.sessionId), {
      endReason: "completed",
      endedAt: Timestamp.fromMillis(2000),
      updatedAt: serverTimestamp(),
    });
    // When: Restart the Deck offline, which still shows the open session, and advance the new run to index one.
    const restart = startStudy({ deckId, cardOrderIds: cards.map(({ id }) => id), uid: "uid" });
    await waitForCloud(() => expect(getStudySession(deckId)?.sessionId).not.toBe(previous.sessionId));
    const restarted = getStudySession(deckId);
    if (restarted === undefined) throw new Error("Expected a restarted session");
    const advance = setStudySessionIndex(deckId, 1);
    await waitForCloud(() => expect(getStudySession(deckId)?.currentIndex).toBe(1));
    // When: Reconnect and wait for the pending writes to finish.
    await enableNetwork(testDb);
    // Then: The restart and the progress succeed, the new run stays open at index one, and the previous run stays completed at 2000.
    await expect(restart).resolves.toBe(restarted.sessionId);
    await expect(advance).resolves.toBe(true);
    await waitForPendingWrites(testDb);
    expect((await readSession(restarted.sessionId)).data()).toMatchObject({ currentIndex: 1, endReason: null });
    expect((await readSession(previous.sessionId)).data()).toMatchObject({
      currentIndex: 1,
      endReason: "completed",
      endedAt: Timestamp.fromMillis(2000),
    });
  });

  // @case FIRESTORE-STUDY-SESSION-19 study-session 19 batch normal
  // @title Start a new run after a completed run created by a device whose clock was ahead
  it("[FIRESTORE-STUDY-SESSION-19] starts a new run after a completed run created ahead of this device's clock", async () => {
    // Given: Another device with a clock one day ahead saved a completed run of the Deck, and this device has received it.
    stop = subscribeStudySessions("uid", vi.fn());
    const aheadId = crypto.randomUUID();
    const ahead = Timestamp.fromMillis(Date.now() + 86_400_000);
    await setDoc(doc(adminDb, "studySession", aheadId), {
      uid: "uid",
      deckId,
      cardOrderIds: cards.map(({ id }) => id),
      currentIndex: 2,
      startedAt: ahead,
      lastStudiedAt: ahead.toMillis(),
      endedAt: ahead,
      endReason: "completed",
      createdAt: ahead,
      updatedAt: serverTimestamp(),
    });
    await waitForCloud(() =>
      expect(studySessionStore.getState().history.map(({ session }) => session.sessionId)).toContain(aheadId)
    );
    expect(getStudySession(deckId)).toBeUndefined();
    // When: Start the Deck on this device.
    const started = await startRemote();
    await waitForPendingWrites(testDb);
    // Then: The new run is the active session at its first Card, and the completed run stays completed.
    expect(started).toMatchObject({ deckId, currentIndex: 0 });
    expect((await readSession(started.sessionId)).data()).toMatchObject({ endReason: null });
    expect((await readSession(aheadId)).data()).toMatchObject({ endReason: "completed" });
    // When: Clear local sessions and resubscribe to the saved runs.
    stop();
    clearStudySessions();
    const onReady = vi.fn();
    stop = subscribeStudySessions("uid", vi.fn(), onReady);
    // Then: The new run is restored as the active session.
    await waitForCloud(() => expect(onReady).toHaveBeenCalled());
    expect(getStudySession(deckId)?.sessionId).toBe(started.sessionId);
  });
});
