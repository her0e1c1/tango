import fs from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteApp, initializeApp } from "firebase/app";
import {
  collection,
  connectFirestoreEmulator,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  waitForPendingWrites,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
} from "firebase/firestore";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { replaceAuthSession } from "@/entities/auth";
import { getCards, subscribeCards } from "@/entities/card";
import { editDeck, getDecks, subscribeDecks } from "@/entities/deck";
import {
  getStudySession,
  startStudy,
  subscribeStudyHistory,
  subscribeStudySessions,
  writeStudySessionPosition,
  type StudyHistoryRecord,
} from "@/entities/study-session";
import { subscribeStudyAnswerHistory, type StudyAnswerHistory } from "@/entities/study-answer";
import { createCard, createDeck } from "@/test/factories";

const connection = vi.hoisted(() => ({ db: undefined as unknown as Firestore, user: { uid: "", isAnonymous: false } }));
vi.mock("@/shared/firebase", () => ({
  get db() {
    return connection.db;
  },
  auth: {
    get currentUser() {
      return connection.user;
    },
  },
}));

const token = { firebase: { sign_in_provider: "google.com", identities: {} } } as const;

describe("Firestore synchronization contracts", () => {
  let environment: RulesTestEnvironment;
  let remote: Firestore;
  let remoteApp: ReturnType<typeof initializeApp>;
  let stops: (() => void)[];
  let uid: string;
  const errors: Error[] = [];
  const onError = (error: Error) => errors.push(error);
  const deckData = (id: string) => ({
    ...createDeck({ id, uid, name: id }),
    deletedAt: null,
    updatedAt: serverTimestamp(),
  });
  const cardData = (id: string, deckId = "deck") => ({
    ...createCard({ id, uid, deckId, frontText: id }),
    updatedAt: serverTimestamp(),
  });
  const answerData = (answeredAt: number, deckId = "deck") => ({
    uid,
    deckId,
    sessionId: "session",
    cardId: "card",
    answer: { type: "rating", rating: "good" },
    answeredAt: Timestamp.fromMillis(answeredAt),
    createdAt: Timestamp.fromMillis(answeredAt),
    updatedAt: serverTimestamp(),
  });
  const seed = (name: string, id: string, data: DocumentData) =>
    environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), name, id), data);
    });
  async function startContent() {
    await Promise.all([
      new Promise<void>((resolve, reject) => stops.push(subscribeDecks(uid, reject, resolve))),
      new Promise<void>((resolve, reject) => stops.push(subscribeCards(uid, reject, resolve))),
    ]);
  }
  function stopContent() {
    for (const stop of stops) stop();
    stops = [];
  }
  // An independent listener establishes that the receiving SDK has observed the server result.
  async function serverBarrier(name: string) {
    await new Promise<void>((resolve, reject) => {
      const stop = onSnapshot(
        query(collection(connection.db, name), where("uid", "==", uid)),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) {
            stop();
            resolve();
          }
        },
        reject
      );
      stops.push(stop);
    });
  }
  function history(limit = 1000, deckId: string | null = "deck", from = 0, to = 10_000) {
    let current: StudyAnswerHistory | undefined;
    const stop = subscribeStudyAnswerHistory(
      { uid, from, to, deckId, limit },
      (value) => {
        current = value;
      },
      onError
    );
    stops.push(stop);
    return { get: () => current, stop };
  }
  async function serverHistory(view: ReturnType<typeof history>, length: number) {
    await vi.waitFor(
      () => {
        if (errors.length) throw errors[0];
        const value = view.get();
        if (value?.source !== "server" || value.hasPendingWrites || value.records.length !== length)
          throw new Error("History has not synchronized");
      },
      { timeout: 10_000 }
    );
  }
  beforeAll(async () => {
    // Given: Establish the shared setup used by the following cases.
    environment = await initializeTestEnvironment({
      projectId: "test-incremental-sync",
      firestore: {
        rules: fs.readFileSync("firestore.rules", "utf8"),
        host: import.meta.env.VITE_DB_HOST,
        port: Number(import.meta.env.VITE_DB_PORT),
      },
    });
  });
  beforeEach(async () => {
    // Given: Establish the shared setup used by the following cases.
    await environment.clearFirestore();
    uid = crypto.randomUUID();
    connection.user = { uid, isAnonymous: false };
    connection.db = environment.authenticatedContext(uid, token).firestore() as unknown as Firestore;
    remoteApp = initializeApp({ projectId: "test-incremental-sync" }, crypto.randomUUID());
    remote = getFirestore(remoteApp);
    connectFirestoreEmulator(remote, import.meta.env.VITE_DB_HOST, Number(import.meta.env.VITE_DB_PORT), {
      mockUserToken: { sub: uid, ...token },
    });
    replaceAuthSession({ status: "authenticated", uid, isAnonymous: false, displayName: null });
    stops = [];
    errors.length = 0;
  });
  afterEach(async () => {
    stopContent();
    vi.restoreAllMocks();
    await enableNetwork(connection.db);
    await waitForPendingWrites(connection.db);
    await deleteApp(remoteApp);
  });
  afterAll(async () => environment.cleanup());

  it("[FIRESTORE-INCREMENTAL-SYNC-01] merges consecutive snapshots without losing unchanged or same-timestamp documents", async () => {
    // Given: Start with empty subscriptions, then load Decks and Cards created in one remote batch.
    await startContent();
    await serverBarrier("deck");
    // Given: Confirm the initial empty result before creating the same-timestamp documents.
    expect(getDecks()).toEqual([]);
    expect(getCards()).toEqual([]);
    const batch = writeBatch(remote);
    for (const id of ["deck", "unchanged"]) batch.set(doc(remote, "deck", id), deckData(id));
    for (const id of ["a", "b"]) batch.set(doc(remote, "card", id), cardData(id));
    await batch.commit();
    const boundary = (await getDoc(doc(remote, "card", "a"))).data()?.updatedAt as Timestamp;
    // Given: Confirm the shared update timestamp and receipt of both Decks and Cards.
    expect(boundary).toEqual((await getDoc(doc(remote, "card", "b"))).data()?.updatedAt);
    await vi.waitFor(() => {
      expect(getCards()).toHaveLength(2);
      expect(getDecks()).toHaveLength(2);
    });
    await serverBarrier("card");
    // When: Exercise `updateDoc` with the prepared inputs.
    await updateDoc(doc(remote, "card", "a"), { frontText: "first edit", updatedAt: serverTimestamp() });
    // Then: Verify the expected result in the assertions below.
    await vi.waitFor(() => expect(getCards().find(({ id }) => id === "a")?.frontText).toBe("first edit"));
    await serverBarrier("card");
    // When: Exercise `updateDoc` with the prepared inputs.
    await updateDoc(doc(remote, "card", "b"), { frontText: "second edit", updatedAt: serverTimestamp() });
    // Then: Verify the expected result in the assertions below.
    await vi.waitFor(() => expect(getCards().find(({ id }) => id === "b")?.frontText).toBe("second edit"));
    expect(getCards().find(({ id }) => id === "a")?.frontText).toBe("first edit");
    await serverBarrier("card");
    expect(getCards().map(({ id }) => id)).toEqual(["a", "b"]);
  });

  it.each(["card", "deck"])("[FIRESTORE-INCREMENTAL-SYNC-02] applies a remote %s tombstone", async (kind) => {
    // Given: Save two Decks with one Card each and receive both Cards before deleting either row's target.
    await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
    await setDoc(doc(remote, "deck", "other"), deckData("other"));
    await setDoc(doc(remote, "card", "a"), cardData("a"));
    await setDoc(doc(remote, "card", "other"), cardData("other", "other"));
    await startContent();
    // Given: Wait for the initial Cards to reach the receiving client.
    await vi.waitFor(() => expect(getCards()).toHaveLength(2));
    await serverBarrier("card");
    // When: Exercise `updateDoc` with the prepared inputs.
    await updateDoc(doc(remote, kind, kind === "deck" ? "deck" : "a"), {
      deletedAt: 1000,
      updatedAt: serverTimestamp(),
    });
    // Then: Verify the expected result in the assertions below.
    await vi.waitFor(() => expect(getCards().map(({ id }) => id)).toEqual(["other"]));
    expect((await getDoc(doc(remote, kind, kind === "deck" ? "deck" : "a"))).data()?.deletedAt).toBe(1000);
  });

  it("[FIRESTORE-INCREMENTAL-SYNC-03] receives stopped changes when subscribing again", async () => {
    // Given: Receive Cards A, B and unchanged before stopping their subscription.
    await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
    for (const id of ["a", "b", "unchanged"]) await setDoc(doc(remote, "card", id), cardData(id));
    await startContent();
    // Given: Confirm all three initial Cards are loaded.
    await vi.waitFor(() => expect(getCards()).toHaveLength(3));
    // When: Stop, edit A, tombstone B and add C remotely, then subscribe again.
    stopContent();
    const batch = writeBatch(remote);
    batch.update(doc(remote, "card", "a"), { frontText: "changed", updatedAt: serverTimestamp() });
    batch.update(doc(remote, "card", "b"), { deletedAt: 1000, updatedAt: serverTimestamp() });
    batch.set(doc(remote, "card", "c"), cardData("c"));
    await batch.commit();
    await startContent();
    // Then: Verify the expected result in the assertions below.
    await vi.waitFor(() => {
      expect(getCards().map(({ id }) => id)).toEqual(["a", "c", "unchanged"]);
      expect(getCards().find(({ id }) => id === "a")?.frontText).toBe("changed");
    });
    expect(errors).toEqual([]);
  });

  it.each([-31_536_000_000, 31_536_000_000])(
    "[FIRESTORE-SNAPSHOT-12] rolls back pending edits with clock offset %s",
    async (offset) => {
      // Given: Use this case's inputs and any shared test setup.
      await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
      await startContent();
      // Given: Confirm the Deck has synchronized before going offline and shifting the clock.
      await vi.waitFor(() => expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("deck"));
      await serverBarrier("deck");
      await disableNetwork(connection.db);
      const now = Date.now();
      const clock = vi.spyOn(Date, "now").mockReturnValue(now + offset);
      // When: Edit the Deck offline with this row's shifted client clock.
      const rejection = editDeck(uid, { id: "deck", name: "pending" }).catch((error: unknown) => error);
      clock.mockRestore();
      // Then: Verify the expected result in the assertions below.
      await vi.waitFor(() => expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("pending"));
      // When: Change the remote owner and reconnect so Rules reject the pending edit.
      await seed("deck", "deck", { ...deckData("deck"), uid: "different-owner" });
      await enableNetwork(connection.db);
      // Then: Verify the expected result in the assertions below.
      await expect(rejection).resolves.toMatchObject({ code: "permission-denied" });
      await waitForPendingWrites(connection.db);
      await serverBarrier("deck");
      await vi.waitFor(() => expect(getDecks().some(({ name }) => name === "pending")).toBe(false));
    }
  );

  it("[FIRESTORE-SNAPSHOT-13] receives the complete repaired snapshot after a validation error", async () => {
    // Given: Use this case's inputs and any shared test setup.
    await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
    stops.push(subscribeDecks(uid, onError));
    // Given: Receive the valid Deck before delivering a batch containing an invalid sibling.
    await vi.waitFor(() => expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("deck"));
    await serverBarrier("deck");
    // Given: Save the existing Deck's change together with a malformed Deck.
    const batch = writeBatch(remote);
    batch.update(doc(remote, "deck", "deck"), { name: "changed", updatedAt: serverTimestamp() });
    batch.set(doc(remote, "deck", "invalid"), { ...deckData("invalid"), name: 42 });
    await batch.commit();
    // When: Receive the malformed snapshot.
    // Then: Report validation errors and retain the preceding complete valid result.
    await vi.waitFor(() => expect(errors.length).toBeGreaterThan(0));
    expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("deck");
    expect(getDecks().map(({ name }) => name)).toEqual(["deck"]);
    expect(errors.length).toBeGreaterThan(0);
    // When: Exercise `updateDoc` with the prepared inputs.
    await updateDoc(doc(remote, "deck", "invalid"), { name: "repaired", updatedAt: serverTimestamp() });
    // Then: Verify the expected result in the assertions below.
    await vi.waitFor(() => expect(getDecks().map(({ name }) => name)).toEqual(["changed", "repaired"]));
  });

  it("[FIRESTORE-STUDY-SESSION-17] shares ended sessions with history while preserving event times", async () => {
    // Given: Prepare `started`, `completed`, `input` and any shared test state below.
    let started: StudyHistoryRecord[] = [];
    let completed: StudyHistoryRecord[] = [];
    const input = { uid, period: { start: 0, end: 3000 }, deckId: "deck" };
    const stopStarted = subscribeStudyHistory(
      { ...input, metric: "started" },
      (records) => {
        started = records;
      },
      onError
    );
    stops.push(
      stopStarted,
      subscribeStudyHistory(
        { ...input, metric: "completed" },
        (records) => {
          completed = records;
        },
        onError
      )
    );
    stops.push(subscribeStudySessions(uid, onError));
    // When: Exercise `startStudy` with the prepared inputs.
    await startStudy({ uid, deckId: "deck", cardOrderIds: ["a", "b"], now: 1000 });
    // Then: Verify the expected result in the assertions below.
    await vi.waitFor(() => {
      expect(started).toHaveLength(1);
      expect(getStudySession("deck")?.lastStudiedAt).toBe(1000);
    });
    // When: Stop start-history delivery, try a foreign owner and complete the session at time 2000.
    stopStarted();
    const foreignHistory = vi.fn();
    stops.push(subscribeStudyHistory({ ...input, uid: "another-owner", metric: "started" }, foreignHistory, onError));
    const session = getStudySession("deck");
    if (!session) throw new Error("Missing session");
    await writeStudySessionPosition({ ...session, lastStudiedAt: 2000 }, 2);
    // Then: Verify the expected result in the assertions below.
    await vi.waitFor(() => {
      expect(completed).toHaveLength(1);
      expect(getStudySession("deck")).toBeUndefined();
    });
    expect(foreignHistory).not.toHaveBeenCalled();
    expect(completed[0]).toMatchObject({ sessionId: session.sessionId, occurredAt: 2000, endedAt: 2000 });
    expect((await getDoc(doc(remote, "studySession", session.sessionId))).data()).toMatchObject({
      lastStudiedAt: 2000,
      updatedAt: expect.any(Timestamp),
    });
    expect(errors).toEqual([]);
  });

  it.each([2, 1000])(
    "[FIRESTORE-STUDY-HISTORY-05] merges more than %s new answers and keeps history scopes independent",
    async (maximum) => {
      // Given: Save one answer and synchronize independent Deck, all-Deck and past-period scopes.
      await setDoc(doc(remote, "studyAnswer", "initial"), answerData(3000));
      const initial = history(maximum);
      const allDecks = history(maximum, null);
      const past = history(maximum, "deck", 0, 2000);
      await serverHistory(initial, 1);
      await serverHistory(allDecks, 1);
      await serverHistory(past, 0);
      // When: Add more answers than this row's limit, including backdated and other-Deck answers.
      for (let offset = 0; offset < maximum + 3; offset += 400) {
        const batch = writeBatch(remote);
        for (let index = offset; index < Math.min(offset + 400, maximum + 3); index += 1)
          batch.set(doc(remote, "studyAnswer", `answer-${String(index).padStart(4, "0")}`), answerData(4000));
        await batch.commit();
      }
      await setDoc(doc(remote, "studyAnswer", "backdated"), answerData(1000));
      await setDoc(doc(remote, "studyAnswer", "foreign-deck"), answerData(5000, "other"));
      await serverHistory(initial, maximum);
      await serverHistory(allDecks, maximum);
      await serverHistory(past, 1);
      // Then: Verify the expected result in the assertions below.
      await vi.waitFor(() =>
        expect(initial.get()?.records[0]?.id).toBe(`answer-${String(maximum + 2).padStart(4, "0")}`)
      );
      expect(initial.get()?.truncated).toBe(true);
      expect(initial.get()?.records.at(-1)?.id).toBe("answer-0003");
      await vi.waitFor(() => expect(allDecks.get()?.records[0]?.id).toBe("foreign-deck"));
      expect(past.get()?.records.map(({ id }) => id)).toEqual(["backdated"]);
      expect(past.get()?.truncated).toBe(false);
      // When: Exercise `setDoc` with the prepared inputs.
      await setDoc(doc(remote, "studyAnswer", "older-live"), answerData(500));
      await serverHistory(past, 2);
      // Then: Verify the expected result in the assertions below.
      expect(initial.get()?.records.at(-1)?.id).toBe("answer-0003");
      // When: Exercise `setDoc` with the prepared inputs.
      await setDoc(doc(remote, "studyAnswer", "newest-live"), answerData(6000));
      // Then: Verify the expected result in the assertions below.
      await vi.waitFor(() => expect(initial.get()?.records[0]?.id).toBe("newest-live"));
      expect(initial.get()?.records).toHaveLength(maximum);
      expect(initial.get()?.records.at(-1)?.id).toBe("answer-0004");
      expect(initial.get()?.truncated).toBe(true);
    },
    30_000
  );

  it.each([false, true])(
    "[FIRESTORE-STUDY-HISTORY-06] receives answers arriving when the listener starts (existing=%s)",
    async (existing) => {
      // Given: Prepare `current`, `added` and any shared test state below.
      if (existing) await setDoc(doc(remote, "studyAnswer", "initial"), answerData(3000));
      let current: StudyAnswerHistory | undefined;
      let added: Promise<void> | undefined;
      // When: Exercise `subscribeStudyAnswerHistory` with the prepared inputs.
      stops.push(
        subscribeStudyAnswerHistory(
          { uid, from: 0, to: 10_000, deckId: "deck", limit: 1000 },
          (value) => {
            current = value;
            added ??= setDoc(doc(remote, "studyAnswer", "during-subscription"), answerData(2000));
          },
          onError
        )
      );
      // Then: Verify the expected result in the assertions below.
      await vi.waitFor(
        () => {
          expect(errors).toEqual([]);
          expect(current).toMatchObject({ source: "server", hasPendingWrites: false });
          expect(current?.records.map(({ id }) => id)).toEqual(
            existing ? ["initial", "during-subscription"] : ["during-subscription"]
          );
        },
        { timeout: 10_000 }
      );
      await added;
    }
  );

  async function expectServerUpdateTime(kind: "deck" | "card" | "studySession" | "studyAnswer") {
    // Given: Prepare `data`, `reference` and any shared test state below.
    await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
    const data: DocumentData = {
      deck: deckData("new"),
      card: cardData("new"),
      studyAnswer: answerData(1000),
      studySession: {
        uid,
        deckId: "deck",
        cardOrderIds: ["a", "b"],
        currentIndex: 0,
        startedAt: Timestamp.fromMillis(1000),
        lastStudiedAt: 1000,
        createdAt: Timestamp.fromMillis(1000),
        endedAt: null,
        endReason: null,
        updatedAt: serverTimestamp(),
      },
    }[kind];
    const reference = doc(remote, kind, "new");
    for (const updatedAt of [1000, Timestamp.fromMillis(1000), undefined]) {
      // Given: Prepare `invalid` and any shared test state below.
      const invalid = Object.fromEntries(
        Object.entries({ ...data, updatedAt }).filter(([, value]) => value !== undefined)
      );
      // When: Evaluate `setDoc` as part of the following checks.
      // Then: Verify the expected result in the assertions below.
      await assertFails(setDoc(reference, invalid));
    }
    // When: Evaluate `setDoc` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    await assertSucceeds(setDoc(reference, data));
    if (kind !== "studyAnswer") {
      const fields = { deck: { name: "edited" }, card: { fsrs: {} }, studySession: { currentIndex: 1 } }[kind];
      // When: Update with a numeric, fixed Timestamp or missing updatedAt inside each assertion.
      // Then: Rules reject each update lacking the server request time.
      for (const updatedAt of [1000, Timestamp.fromMillis(1000), undefined])
        await assertFails(updateDoc(reference, { ...fields, ...(updatedAt === undefined ? {} : { updatedAt }) }));
      // When: Update with serverTimestamp inside the following assertion.
      // Then: Rules permit the server-timed update.
      await assertSucceeds(updateDoc(reference, { ...fields, updatedAt: serverTimestamp() }));
    }
  }

  it("[FIRESTORE-RULES-DECK-27] requires server update times for deck writes", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("deck");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "deck", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  it("[FIRESTORE-RULES-CARD-27] requires server update times for card writes", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("card");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "card", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  it("[FIRESTORE-RULES-STUDY-SESSION-04] requires server update times for studySession writes", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("studySession");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "studySession", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  it("[FIRESTORE-RULES-STUDY-ANSWER-05] requires server update times for studyAnswer writes", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("studyAnswer");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "studyAnswer", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  it("[FIRESTORE-DECK-07] reads and edits a legacy Deck without exposing or changing isPublic", async () => {
    // Given: A Deck saved before visibility was removed still stores isPublic: true.
    await seed("deck", "deck", { ...deckData("deck"), isPublic: true });
    await startContent();
    await vi.waitFor(() => expect(getDecks().map(({ id }) => id)).toEqual(["deck"]));
    // Then: The application Deck carries no visibility field.
    expect(getDecks()[0]).not.toHaveProperty("isPublic");
    // When: The owner renames the Deck through the Entity operation.
    await editDeck(uid, { id: "deck", name: "renamed" });
    // Then: Rules accept the edit and the untouched legacy field stays on the server.
    await vi.waitFor(async () =>
      expect((await getDoc(doc(remote, "deck", "deck"))).data()).toMatchObject({ name: "renamed", isPublic: true })
    );
    await vi.waitFor(() => expect(getDecks()[0]).toMatchObject({ id: "deck", name: "renamed" }));
    expect(getDecks()[0]).not.toHaveProperty("isPublic");
    expect(errors).toEqual([]);
  });
});
