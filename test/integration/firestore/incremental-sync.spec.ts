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
    // Given: Two independent clients have access to the same account.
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

  // @document integration/firestore/incremental-sync Incremental Sync Firestore Integration | Check that successive updates and resumed subscriptions retain every unaffected document. [AGENTS](./AGENTS.md#共通前提) [persistence](../../e2e/persistence.md) [snapshot](./snapshot.md)
  // @case FIRESTORE-INCREMENTAL-SYNC-01 incremental-sync 1 read normal
  it("[FIRESTORE-INCREMENTAL-SYNC-01] merges consecutive snapshots without losing unchanged or same-timestamp documents", async () => {
    // Given: Start with empty subscriptions, then load Decks and Cards created in one remote batch.
    await startContent();
    await serverBarrier("deck");
    expect(getDecks()).toEqual([]);
    expect(getCards()).toEqual([]);
    const batch = writeBatch(remote);
    for (const id of ["deck", "unchanged"]) batch.set(doc(remote, "deck", id), deckData(id));
    for (const id of ["a", "b"]) batch.set(doc(remote, "card", id), cardData(id));
    await batch.commit();
    const boundary = (await getDoc(doc(remote, "card", "a"))).data()?.updatedAt as Timestamp;
    expect(boundary).toEqual((await getDoc(doc(remote, "card", "b"))).data()?.updatedAt);
    await vi.waitFor(() => {
      expect(getCards()).toHaveLength(2);
      expect(getDecks()).toHaveLength(2);
    });
    await serverBarrier("card");
    // When: Remotely edit Card A after receiving the same-timestamp batch.
    await updateDoc(doc(remote, "card", "a"), { frontText: "first edit", updatedAt: serverTimestamp() });
    // Then: Card A receives its first edit.
    await vi.waitFor(() => expect(getCards().find(({ id }) => id === "a")?.frontText).toBe("first edit"));
    await serverBarrier("card");
    // When: Remotely edit Card B in the next snapshot.
    await updateDoc(doc(remote, "card", "b"), { frontText: "second edit", updatedAt: serverTimestamp() });
    // Then: Both Card identities and A's preceding edit survive B's update.
    await vi.waitFor(() => expect(getCards().find(({ id }) => id === "b")?.frontText).toBe("second edit"));
    expect(getCards().find(({ id }) => id === "a")?.frontText).toBe("first edit");
    await serverBarrier("card");
    expect(getCards().map(({ id }) => id)).toEqual(["a", "b"]);
  });

  // @case FIRESTORE-INCREMENTAL-SYNC-02 incremental-sync 2 batch normal
  // @title Hides remotely deleted Cards or their parent Deck while preserving unrelated Cards
  it.each(["card", "deck"])("[FIRESTORE-INCREMENTAL-SYNC-02] applies a remote %s tombstone", async (kind) => {
    // Given: Save two Decks with one Card each and receive both Cards before deleting either row's target.
    await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
    await setDoc(doc(remote, "deck", "other"), deckData("other"));
    await setDoc(doc(remote, "card", "a"), cardData("a"));
    await setDoc(doc(remote, "card", "other"), cardData("other", "other"));
    await startContent();
    await vi.waitFor(() => expect(getCards()).toHaveLength(2));
    await serverBarrier("card");
    // When: Delete a card or its parent on another client.
    await updateDoc(doc(remote, kind, kind === "deck" ? "deck" : "a"), {
      deletedAt: 1000,
      updatedAt: serverTimestamp(),
    });
    // Then: Deleted content disappears while unrelated data remains.
    await vi.waitFor(() => expect(getCards().map(({ id }) => id)).toEqual(["other"]));
    expect((await getDoc(doc(remote, kind, kind === "deck" ? "deck" : "a"))).data()?.deletedAt).toBe(1000);
  });

  // @case FIRESTORE-INCREMENTAL-SYNC-03 incremental-sync 3 read normal
  it("[FIRESTORE-INCREMENTAL-SYNC-03] receives stopped changes when subscribing again", async () => {
    // Given: Receive Cards A, B and unchanged before stopping their subscription.
    await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
    for (const id of ["a", "b", "unchanged"]) await setDoc(doc(remote, "card", id), cardData(id));
    await startContent();
    await vi.waitFor(() => expect(getCards()).toHaveLength(3));
    // When: Stop, edit A, tombstone B and add C remotely, then subscribe again.
    stopContent();
    const batch = writeBatch(remote);
    batch.update(doc(remote, "card", "a"), { frontText: "changed", updatedAt: serverTimestamp() });
    batch.update(doc(remote, "card", "b"), { deletedAt: 1000, updatedAt: serverTimestamp() });
    batch.set(doc(remote, "card", "c"), cardData("c"));
    await batch.commit();
    await startContent();
    // Then: Current cards are delivered without duplicates or lost edits.
    await vi.waitFor(() => {
      expect(getCards().map(({ id }) => id)).toEqual(["a", "c", "unchanged"]);
      expect(getCards().find(({ id }) => id === "a")?.frontText).toBe("changed");
    });
    expect(errors).toEqual([]);
  });

  // @document integration/firestore/snapshot Snapshot Firestore Integration | Check initial and changed Card and Deck results, including validation, recovery, authorization and cancellation. [AGENTS](./AGENTS.md#共通前提) [subscriptions](./subscriptions.md) [card-fsrs](./card-fsrs.md) [study-session](./study-session.md) [study-history](./study-history.md)
  // @case FIRESTORE-SNAPSHOT-12 snapshot 12 batch error
  // @title Rolls back rejected offline Deck edits despite client clock offsets
  it.each([-31_536_000_000, 31_536_000_000])(
    "[FIRESTORE-SNAPSHOT-12] rolls back pending edits with clock offset %s",
    async (offset) => {
      // Given: An active subscription has received confirmed data.
      await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
      await startContent();
      await vi.waitFor(() => expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("deck"));
      await serverBarrier("deck");
      await disableNetwork(connection.db);
      const now = Date.now();
      const clock = vi.spyOn(Date, "now").mockReturnValue(now + offset);
      // When: Edit the Deck name to pending while offline with the client clock shifted by -31536000000 or +31536000000 milliseconds, in independent cases.
      const rejection = editDeck(uid, { id: "deck", name: "pending" }).catch((error: unknown) => error);
      clock.mockRestore();
      // Then: The local pending Deck name is visible before server rejection.
      await vi.waitFor(() => expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("pending"));
      // When: Change the remote owner and reconnect so Rules reject the pending edit.
      await seed("deck", "deck", { ...deckData("deck"), uid: "different-owner" });
      await enableNetwork(connection.db);
      // Then: Rejected changes are rolled back.
      await expect(rejection).resolves.toMatchObject({ code: "permission-denied" });
      await waitForPendingWrites(connection.db);
      await serverBarrier("deck");
      await vi.waitFor(() => expect(getDecks().some(({ name }) => name === "pending")).toBe(false));
    }
  );

  // @case FIRESTORE-SNAPSHOT-13 snapshot 13 read error
  it("[FIRESTORE-SNAPSHOT-13] receives the complete repaired snapshot after a validation error", async () => {
    // Given: An active subscription has received a valid Deck.
    await setDoc(doc(remote, "deck", "deck"), deckData("deck"));
    stops.push(subscribeDecks(uid, onError));
    await vi.waitFor(() => expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("deck"));
    await serverBarrier("deck");
    // When: Save the existing Deck's change together with a malformed Deck, written without Rules because they reject it.
    await environment.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const batch = writeBatch(db);
      batch.update(doc(db, "deck", "deck"), { name: "changed", updatedAt: serverTimestamp() });
      batch.set(doc(db, "deck", "invalid"), { ...deckData("invalid"), name: 42 });
      await batch.commit();
    });
    // Then: Report validation errors and retain the preceding complete valid result.
    await vi.waitFor(() => expect(errors.length).toBeGreaterThan(0));
    expect(getDecks().find(({ id }) => id === "deck")?.name).toBe("deck");
    expect(getDecks().map(({ name }) => name)).toEqual(["deck"]);
    expect(errors.length).toBeGreaterThan(0);
    // When: Repair the invalid document.
    await updateDoc(doc(remote, "deck", "invalid"), { name: "repaired", updatedAt: serverTimestamp() });
    // Then: All changes in the repaired result are reflected together.
    await vi.waitFor(() => expect(getDecks().map(({ name }) => name)).toEqual(["changed", "repaired"]));
  });

  // @document integration/firestore/study-session Study Session Firestore Integration | Check saved position and order, restart, completion, abandonment and recovery across subscriptions. [PLAYWRIGHT-STUDY-SESSION-START-04](../playwright/study-session-start.md#playwright-study-session-start-04) [STUDY-SESSION-03](../../e2e/study-session.md#study-session-03) [STUDY-SESSION-05](../../e2e/study-session.md#study-session-05) [PERSISTENCE-02](../../e2e/persistence.md#persistence-02) [AGENTS](./AGENTS.md#共通前提) [rules-study-session](./rules-study-session.md) [study-answer](./study-answer.md)
  // @case FIRESTORE-STUDY-SESSION-17 study-session 17 read normal
  it("[FIRESTORE-STUDY-SESSION-17] shares ended sessions with history while preserving event times", async () => {
    // Given: Started and completed history subscriptions observe the owner's Deck.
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
    // When: Start a study session at time 1000.
    await startStudy({ uid, deckId: "deck", cardOrderIds: ["a", "b"], now: 1000 });
    // Then: Started history contains the session and its active position uses time 1000.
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
    // Then: Completion removes the active session and preserves event time 2000 without exposing foreign history.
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

  // @document integration/firestore/study-history Study History Firestore Integration | Check bounded history queries, live updates, period and deck filters and offline results. [STUDY-SESSION-09](../../e2e/study-session.md#study-session-09) [STUDY-SESSION-12](../../e2e/study-session.md#study-session-12) [AGENTS](./AGENTS.md#共通前提) [incremental-sync](./incremental-sync.md)
  // @case FIRESTORE-STUDY-HISTORY-05 study-history 5 read normal
  // @title Maintains bounded live answer history independently for each Deck and period
  it.each([2, 1000])(
    "[FIRESTORE-STUDY-HISTORY-05] merges more than %s new answers and keeps history scopes independent",
    async (maximum) => {
      // Given: Independent history limits are 2 and 1000 records. Save one answer and synchronize the selected-Deck, all-Deck, and past-period history scopes.
      await setDoc(doc(remote, "studyAnswer", "initial"), answerData(3000));
      const initial = history(maximum);
      const allDecks = history(maximum, null);
      const past = history(maximum, "deck", 0, 2000);
      await serverHistory(initial, 1);
      await serverHistory(allDecks, 1);
      await serverHistory(past, 0);
      // When: Add limit + 3 same-time answers, one backdated answer at 1000 milliseconds, and an answer for another Deck at 5000 milliseconds.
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
      // Then: Each scope keeps its newest matching records and reports whether older matches were truncated.
      await vi.waitFor(() =>
        expect(initial.get()?.records[0]?.id).toBe(`answer-${String(maximum + 2).padStart(4, "0")}`)
      );
      expect(initial.get()?.truncated).toBe(true);
      expect(initial.get()?.records.at(-1)?.id).toBe("answer-0003");
      await vi.waitFor(() => expect(allDecks.get()?.records[0]?.id).toBe("foreign-deck"));
      expect(past.get()?.records.map(({ id }) => id)).toEqual(["backdated"]);
      expect(past.get()?.truncated).toBe(false);
      // When: Add another answer in the earlier period.
      await setDoc(doc(remote, "studyAnswer", "older-live"), answerData(500));
      await serverHistory(past, 2);
      // Then: The earlier-period update leaves the current bounded history unchanged.
      expect(initial.get()?.records.at(-1)?.id).toBe("answer-0003");
      // When: Add the newest answer in the current period.
      await setDoc(doc(remote, "studyAnswer", "newest-live"), answerData(6000));
      // Then: Each scope keeps its newest matching records and reports whether older matches were truncated.
      await vi.waitFor(() => expect(initial.get()?.records[0]?.id).toBe("newest-live"));
      expect(initial.get()?.records).toHaveLength(maximum);
      expect(initial.get()?.records.at(-1)?.id).toBe("answer-0004");
      expect(initial.get()?.truncated).toBe(true);
    },
    30_000
  );

  // @case FIRESTORE-STUDY-HISTORY-06 study-history 6 read normal
  // @title Delivers answers arriving during initial history subscription without loss or duplication
  it.each([false, true])(
    "[FIRESTORE-STUDY-HISTORY-06] receives answers arriving when the listener starts (existing=%s)",
    async (existing) => {
      // Given: Independent history subscriptions start with no saved answers or one initial answer at 3000 milliseconds. Both receive another answer at 2000 milliseconds during subscription.
      if (existing) await setDoc(doc(remote, "studyAnswer", "initial"), answerData(3000));
      let current: StudyAnswerHistory | undefined;
      let added: Promise<void> | undefined;
      // When: Start the listener with or without existing answers.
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
      // Then: No incoming answer is lost or duplicated.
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
      // Given: The write uses a number, a fixed timestamp or no update time.
      const invalid = Object.fromEntries(
        Object.entries({ ...data, updatedAt }).filter(([, value]) => value !== undefined)
      );
      // When: Create the document with the supplied update time.
      // Then: Rules reject each untrusted update time.
      await assertFails(setDoc(reference, invalid));
    }
    // When: Create the document with a server timestamp.
    // Then: Rules allow the server-timed write.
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

  // @document integration/firestore/rules-deck Rules Deck Firestore Integration | Check deck ownership, authorized queries, server timestamps and deletion restrictions. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)
  // @case FIRESTORE-RULES-DECK-27 rules-deck 27 write error
  it("[FIRESTORE-RULES-DECK-27] requires server update times for deck writes", async () => {
    // Given: An owner write requires a trusted update time.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("deck");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "deck", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  // @document integration/firestore/rules-card Rules Card Firestore Integration | Check card ownership, valid study states, immutable fields and deletion restrictions. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)
  // @case FIRESTORE-RULES-CARD-27 rules-card 27 write error
  it("[FIRESTORE-RULES-CARD-27] requires server update times for card writes", async () => {
    // Given: An owner write requires a trusted update time.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("card");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "card", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  // @document integration/firestore/rules-study-session Rules Study Session Firestore Integration | Check read and write access to private sessions and restrictions on changing ownership. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)
  // @case FIRESTORE-RULES-STUDY-SESSION-04 rules-study-session 4 write error
  it("[FIRESTORE-RULES-STUDY-SESSION-04] requires server update times for studySession writes", async () => {
    // Given: An owner write requires a trusted update time.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("studySession");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "studySession", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  // @document integration/firestore/rules-study-answer Rules Study Answer Firestore Integration | Check authorization and immutability of private answer history. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)
  // @case FIRESTORE-RULES-STUDY-ANSWER-05 rules-study-answer 5 write error
  it("[FIRESTORE-RULES-STUDY-ANSWER-05] requires server update times for studyAnswer writes", async () => {
    // Given: An owner write requires a trusted update time.
    // When: Attempt the timestamp variants through the shared write helper.
    await expectServerUpdateTime("studyAnswer");
    // Then: The authorized write has a saved Timestamp.
    expect((await getDoc(doc(remote, "studyAnswer", "new"))).data()?.updatedAt).toBeInstanceOf(Timestamp);
  });

  // @case FIRESTORE-DECK-07 deck 7 write normal
  it("[FIRESTORE-DECK-07] reads and edits a legacy Deck without exposing or changing isPublic", async () => {
    // Given: A Deck saved before visibility was removed still stores isPublic: true.
    await seed("deck", "deck", { ...deckData("deck"), isPublic: true });
    // When: Subscribe to the owner's Decks.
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
