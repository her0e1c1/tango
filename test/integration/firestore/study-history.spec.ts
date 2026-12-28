import "@/test/initializeTestFirestore";
import { deleteApp, getApps, initializeApp } from "firebase/app";
import {
  disableNetwork,
  doc,
  enableNetwork,
  Timestamp,
  writeBatch,
  connectFirestoreEmulator,
  getFirestore,
  setDoc,
  serverTimestamp,
  onSnapshot,
  collection,
  query,
  where,
} from "firebase/firestore";
import { afterAll, onTestFinished, describe, expect, it, vi } from "vitest";
import { subscribeStudyHistory, subscribeStudySessions, type StudyHistoryRecord } from "@/entities/study-session";
import { subscribeStudyAnswerHistory, writeStudyAnswer, type StudyAnswerHistory } from "@/entities/study-answer";
import { auth } from "@/shared/firebase";
import { seedWithoutRules, testDb } from "@/test/initializeTestFirestore";

vi.mock("@/shared/firebase", async () => ({
  db: (await import("@/test/initializeTestFirestore")).testDb,
  auth: { currentUser: { uid: "uid", isAnonymous: false } },
}));

afterAll(async () => {
  await Promise.all(getApps().map(deleteApp));
});

describe("Firestore history reads", () => {
  // @case FIRESTORE-STUDY-HISTORY-01 study-history 1 batch both
  // | Deck | Count | startedAt | endedAt | endReason |
  // | --- | --- | --- | --- | --- |
  // | Selected | 130 | start | null | null |
  // | Other | 1 | start | start | completed |
  // | Selected | 1 | start - 1 | start | completed |
  // | Selected | 1 | start - 1 | start | abandoned |
  // | Selected | 1 | start + 1 | start + 1 | completed |
  it("[FIRESTORE-STUDY-HISTORY-01] reads period and Deck filters online and from cache", async () => {
    // A unique narrow interval isolates this query from other emulator tests without limiting record count.
    // Given: Each one-card session has a unique ID. The requested period is [start, start + 1) in Unix milliseconds.
    const start = Date.now() + 1_000_000_000;
    const period = { start, end: start + 1 };
    const deckId = crypto.randomUUID();
    const otherDeck = crypto.randomUUID();
    const batch = writeBatch(testDb);
    const document = (
      deck: string,
      startedAt: number,
      endedAt: number | null,
      endReason: "completed" | "abandoned" | null
    ) => ({
      uid: "uid",
      deckId: deck,
      cardOrderIds: ["card"],
      currentIndex: 0,
      startedAt: Timestamp.fromMillis(startedAt),
      endedAt: endedAt === null ? null : Timestamp.fromMillis(endedAt),
      endReason,
      createdAt: Timestamp.fromMillis(startedAt),
      updatedAt: serverTimestamp(),
      lastStudiedAt: endedAt ?? startedAt,
    });
    for (let i = 0; i < 130; i += 1)
      batch.set(doc(testDb, "studySession", crypto.randomUUID()), document(deckId, start, null, null));
    batch.set(doc(testDb, "studySession", crypto.randomUUID()), document(otherDeck, start, start, "completed"));
    batch.set(doc(testDb, "studySession", crypto.randomUUID()), document(deckId, start - 1, start, "completed"));
    batch.set(doc(testDb, "studySession", crypto.randomUUID()), document(deckId, start - 1, start, "abandoned"));
    batch.set(doc(testDb, "studySession", crypto.randomUUID()), document(deckId, start + 1, start + 1, "completed"));
    await batch.commit();

    // The shared reader maps each query action to its requested server/cache snapshot check.
    async function read(deck: string | null, metric: "started" | "completed", cached = false) {
      let records: StudyHistoryRecord[] | undefined;
      let fromCache: boolean | undefined;
      let failure: Error | undefined;
      // When: Subscribe to the requested owner, period, Deck, and metric.
      const stop = subscribeStudyHistory(
        { uid: "uid", period, deckId: deck, metric },
        (value, cache) => {
          if (cache === cached) {
            records = value;
            fromCache = cache;
          }
        },
        (error) => {
          failure = error;
        }
      );
      try {
        // Then: Wait for the requested cache/server snapshot or propagate its error.
        await vi.waitFor(
          () => {
            if (failure) throw failure;
            expect(records).toBeDefined();
          },
          { timeout: 10_000 }
        );
        return { records: records ?? [], fromCache };
      } finally {
        stop();
      }
    }
    // When: Read starts and completions across both decks, then for the selected deck alone.
    const stopSessions = subscribeStudySessions("uid", () => undefined);
    onTestFinished(stopSessions);
    // Then: Starts use the start time and completions use the end time. Abandoned sessions do not count as completed.
    // | Metric | Deck | Expected server records |
    // | --- | --- | --- |
    // | Started | All | 131 |
    // | Completed | All | One from each deck |
    // | Started | Selected | 130 active sessions started at start |
    // | Completed | Selected | One session started at start - 1 and completed at start |
    expect((await read(null, "started")).records).toHaveLength(131);
    expect((await read(null, "completed")).records.map((record) => record.deckId).sort()).toEqual(
      [deckId, otherDeck].sort()
    );
    expect((await read(deckId, "started")).records).toEqual(
      Array.from({ length: 130 }, () =>
        expect.objectContaining({
          deckId,
          occurredAt: start,
          sessionId: expect.any(String),
          startedAt: start,
          endedAt: null,
          endReason: null,
          cardCount: 1,
        })
      )
    );
    expect((await read(deckId, "completed")).records).toEqual([
      expect.objectContaining({
        deckId,
        occurredAt: start,
        sessionId: expect.any(String),
        startedAt: start - 1,
        endedAt: start,
        endReason: "completed",
        cardCount: 1,
      }),
    ]);
    // When: Disconnect the synchronized client.
    await disableNetwork(testDb);
    try {
      // When: Read starts and completions for the selected deck offline.
      const cached = await read(deckId, "started", true);
      // Then: The cache supplies 130 starts and one completion.
      expect(cached.fromCache).toBe(true);
      expect(cached.records).toHaveLength(130);
      expect((await read(deckId, "completed", true)).records).toHaveLength(1);
    } finally {
      await enableNetwork(testDb);
    }
    // When: Replace the owner's subscriptions with subscriptions for another UID.
    stopSessions();
    const stopForeign = subscribeStudySessions("another-user", () => undefined);
    onTestFinished(stopForeign);
    const denied = await new Promise<Error>((resolve, reject) => {
      const stop = subscribeStudyHistory(
        { uid: "another-user", period, deckId: null, metric: "started" },
        (_records, cache) => {
          if (!cache) {
            stop();
            reject(new Error("A foreign history query must be denied"));
          }
        },
        (error) => {
          stop();
          resolve(error);
        }
      );
    });
    // Then: The rejected history subscription reports permission-denied.
    expect(denied).toMatchObject({ code: "permission-denied" });
  }, 30_000);
});

async function readAnswerHistory(input: Parameters<typeof subscribeStudyAnswerHistory>[0], cached = false) {
  let history: StudyAnswerHistory | undefined;
  let failure: Error | undefined;
  const stop = subscribeStudyAnswerHistory(
    input,
    (value) => {
      if (cached || value.source === "server") history = value;
    },
    (error) => {
      failure = error;
    }
  );
  try {
    await vi.waitFor(() => {
      if (failure) throw failure;
      if (!history) throw new Error("Waiting for history snapshot");
    });
    if (!history) throw new Error("Missing history snapshot");
    return history;
  } finally {
    stop();
  }
}

describe("Bounded answer history", () => {
  // @case FIRESTORE-STUDY-HISTORY-02 study-history 2 read both
  // | Source | Conditions |
  // | --- | --- |
  // | Server | All decks or one, limits of 2 and 10 |
  // | Signed-in offline | History cached for the requested dates |
  // | Anonymous | Personal history cached |
  // | Uncached dates | Offline, no local records |
  it("[FIRESTORE-STUDY-HISTORY-02] reads bounded answers in stable order with source metadata", async () => {
    // Given: The requested period has several answers including ties.
    const from = Date.now() + 2_000_000_000;
    const deckId = crypto.randomUUID();
    const prefix = crypto.randomUUID();
    const millisecondId = `${prefix}-milliseconds`;
    const millisecondTime = Date.UTC(2040, 0, 1) + 500;
    const millisecondTimestamp = Timestamp.fromMillis(millisecondTime);
    const batch = writeBatch(testDb);
    batch.set(doc(testDb, "studyAnswer", millisecondId), {
      uid: "uid",
      deckId,
      sessionId: "millisecond-session",
      cardId: "card",
      answer: { type: "rating", rating: "good" },
      answeredAt: millisecondTimestamp,
      createdAt: millisecondTimestamp,
      updatedAt: serverTimestamp(),
    });
    for (const [id, rating, time, deck] of [
      ["a", "again", from, deckId],
      ["b", "hard", from, deckId],
      ["c", "good", from, deckId],
      ["d", "easy", from, deckId],
      ["e", "good", from, `${deckId}-other`],
      ["f", "good", from - 1, deckId],
      ["g", "good", from + 1, deckId],
    ] as const) {
      const timestamp = Timestamp.fromMillis(time);
      batch.set(doc(testDb, "studyAnswer", `${prefix}-${id}`), {
        uid: "uid",
        deckId: deck,
        sessionId: "session",
        cardId: "card",
        answer: { type: "rating", rating },
        answeredAt: timestamp,
        createdAt: timestamp,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    // Given: The Rules reject an invalid rating, so seed that answer with Rules disabled as data saved before them.
    await seedWithoutRules("studyAnswer", `${prefix}-h`, {
      uid: "uid",
      deckId,
      sessionId: "session",
      cardId: "card",
      answer: { type: "rating", rating: "invalid" },
      answeredAt: Timestamp.fromMillis(from),
      createdAt: Timestamp.fromMillis(from),
      updatedAt: serverTimestamp(),
    });
    const input = { uid: "uid", from, to: from + 1, deckId, limit: 10 };
    // When: Read answer history from the prepared server fixtures.
    const online = await readAnswerHistory(input);
    // Then: The server returns d, c, b and a in order, one invalid record, no pending writes and no truncation.
    expect(online).toMatchObject({ source: "server", truncated: false, invalidCount: 1, hasPendingWrites: false });
    expect(online.records.map((record) => record.id)).toEqual(["d", "c", "b", "a"].map((id) => `${prefix}-${id}`));
    // When: Query without a Deck constraint inside the following assertion.
    // Then: Include all five valid answers in the requested period.
    expect((await readAnswerHistory({ ...input, deckId: null })).records).toHaveLength(5);
    // When: Query with a limit of two documents.
    const bounded = await readAnswerHistory({ ...input, limit: 2 });
    // Then: Report truncation and the invalid document while returning only the valid answer.
    expect(bounded).toMatchObject({ truncated: true, invalidCount: 1 });
    expect(bounded.records.map((record) => record.id)).toEqual([`${prefix}-d`]);
    // When: Query the independent millisecond-precision period.
    const milliseconds = await readAnswerHistory({ ...input, from: millisecondTime, to: millisecondTime + 1 });
    // Then: Preserve the answer's identifiers, rating and exact millisecond time.
    expect(milliseconds.records).toEqual([
      {
        id: millisecondId,
        deckId,
        sessionId: "millisecond-session",
        answeredAt: 2_208_988_800_500,
        rating: "good",
      },
    ]);
    // When: Read the bounded history for each source.
    await disableNetwork(testDb);
    try {
      // When: Read answer history from cache while offline.
      // Then: Return the same records as the server read with a cache source.
      expect(await readAnswerHistory(input, true)).toMatchObject({ source: "cache", records: online.records });
      const user = auth.currentUser;
      if (!user) throw new Error("Missing test user");
      // Given: The same cached history is available to the application's anonymous-account path.
      Object.assign(user, { isAnonymous: true });
      // When: Read through that path inside the following assertion.
      // Then: Return the cached records without changing their source.
      expect(await readAnswerHistory(input, true)).toMatchObject({ source: "cache", records: online.records });
      // When: Read a period absent from cache inside the following assertion.
      // Then: Return an empty, non-truncated cache result.
      expect(await readAnswerHistory({ ...input, from: from + 100, to: from + 101 }, true)).toMatchObject({
        source: "cache",
        records: [],
        truncated: false,
      });
    } finally {
      Object.assign(auth.currentUser ?? {}, { isAnonymous: false });
      await enableNetwork(testDb);
    }
  });

  // @case FIRESTORE-STUDY-HISTORY-03 study-history 3 read error
  // | Invalid filter | Examples |
  // | --- | --- |
  // | Owner | Empty or different UID |
  // | Deck | Empty ID |
  // | Period | Reversed, equal or non-finite bounds |
  // | Limit | 0, fractional or 1001 |
  it("[FIRESTORE-STUDY-HISTORY-03] rejects invalid bounds and foreign owners before subscribing", () => {
    // Given: The requested scope has an invalid filter or owner.
    const input = { uid: "uid", from: 100, to: 200, deckId: null, limit: 10 };
    for (const invalid of [
      { uid: "" },
      { uid: "foreign" },
      { deckId: "" },
      { from: 200 },
      { from: 201 },
      { from: NaN },
      { to: Infinity },
      { limit: 0 },
      { limit: 1.5 },
      { limit: 1001 },
    ]) {
      // When: Start the history subscription.
      // Then: Invalid requests are rejected before delivery.
      expect(() => subscribeStudyAnswerHistory({ ...input, ...invalid }, vi.fn(), vi.fn())).toThrow();
    }
  });
  // @case FIRESTORE-STUDY-HISTORY-04 study-history 4 batch normal
  it("[FIRESTORE-STUDY-HISTORY-04] streams local writes, acknowledgements and remote changes until stopped", async () => {
    // Given: Two clients share a single deck and a one-millisecond history range.
    const from = Date.now() + 3_000_000_000;
    const deckId = crypto.randomUUID();
    const input = { uid: "uid", from, to: from + 1, deckId, limit: 10 };
    const remoteApp = initializeApp({ projectId: "test" }, crypto.randomUUID());
    const remote = getFirestore(remoteApp);
    connectFirestoreEmulator(remote, import.meta.env.VITE_DB_HOST, Number.parseInt(import.meta.env.VITE_DB_PORT, 10), {
      mockUserToken: { user_id: "uid", firebase: { sign_in_provider: "google.com", identities: {} } },
    });
    const snapshots: StudyAnswerHistory[] = [];
    const errors: Error[] = [];
    // Given: Subscribe to the initially empty answer-history scope.
    const stop = subscribeStudyAnswerHistory(
      input,
      (value) => snapshots.push(value),
      (error) => errors.push(error)
    );
    let stopObserver: (() => void) | undefined;
    try {
      // Given: Confirm the receiving subscription has synchronized with the empty server result.
      await vi.waitFor(() => expect(snapshots.at(-1)).toMatchObject({ source: "server", records: [] }));
      // When: Disconnect the receiving client.
      await disableNetwork(testDb);
      // When: Save a new answer while offline.
      const committed = writeStudyAnswer({
        id: crypto.randomUUID(),
        uid: "uid",
        deckId,
        sessionId: "session",
        cardId: "card",
        rating: "good",
        answeredAt: from,
      });
      // Then: The cache shows a pending Good answer.
      await vi.waitFor(() =>
        expect(snapshots.at(-1)).toMatchObject({
          source: "cache",
          hasPendingWrites: true,
          records: [expect.objectContaining({ rating: "good" })],
        })
      );
      // When: Reconnect and wait for the write to commit.
      await enableNetwork(testDb);
      await committed;
      // Then: The server confirms the Good answer with no pending writes.
      await vi.waitFor(() =>
        expect(snapshots.at(-1)).toMatchObject({
          source: "server",
          hasPendingWrites: false,
          records: [expect.objectContaining({ rating: "good" })],
        })
      );
      const remoteId = crypto.randomUUID();
      const timestamp = Timestamp.fromMillis(from);
      // When: Add an Easy answer from the second client.
      await setDoc(doc(remote, "studyAnswer", remoteId), {
        uid: "uid",
        deckId,
        sessionId: "session",
        cardId: "card",
        answer: { type: "rating", rating: "easy" },
        answeredAt: timestamp,
        createdAt: timestamp,
        updatedAt: serverTimestamp(),
      });
      // Then: The server reports both answers including the new Easy rating.
      await vi.waitFor(() => {
        expect(snapshots.at(-1)?.source).toBe("server");
        expect(snapshots.at(-1)?.records).toHaveLength(2);
        expect(snapshots.at(-1)?.records).toContainEqual(expect.objectContaining({ id: remoteId, rating: "easy" }));
      });
      // When: Unsubscribe and save an Again answer on the second client.
      stop();
      const count = snapshots.length;
      const laterId = crypto.randomUUID();
      let observed = false;
      stopObserver = onSnapshot(
        query(collection(testDb, "studyAnswer"), where("uid", "==", "uid"), where("deckId", "==", deckId)),
        { includeMetadataChanges: true },
        (snapshot) => {
          observed = !snapshot.metadata.fromCache && snapshot.docs.some((answer) => answer.id === laterId);
        },
        (error) => errors.push(error)
      );
      await setDoc(doc(remote, "studyAnswer", laterId), {
        uid: "uid",
        deckId,
        sessionId: "session",
        cardId: "card",
        answer: { type: "rating", rating: "again" },
        answeredAt: timestamp,
        createdAt: timestamp,
        updatedAt: serverTimestamp(),
      });
      // Then: An independent listener sees the new answer, while the stopped listener keeps its two results and receives no errors.
      await vi.waitFor(() => expect(observed).toBe(true));
      expect(snapshots).toHaveLength(count);
      expect(snapshots.at(-1)?.records).toHaveLength(2);
      expect(snapshots.at(-1)?.records).toContainEqual(expect.objectContaining({ id: remoteId, rating: "easy" }));
      expect(errors).toEqual([]);
    } finally {
      stop();
      stopObserver?.();
      await enableNetwork(testDb);
      await deleteApp(remoteApp);
    }
  }, 20_000);
});
