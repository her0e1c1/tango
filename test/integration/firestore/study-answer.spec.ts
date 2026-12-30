import { calculateFsrsState, getCards, subscribeCards, clearRemoteCards } from "@/entities/card";
import { parseCardDocument } from "@/entities/card/api/document";
import fs from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc as saveDocument,
  type DocumentReference,
  type DocumentData,
  Timestamp,
  updateDoc as updateDocument,
  where,
  waitForPendingWrites,
  type Firestore,
  type QueryConstraint,
} from "firebase/firestore";
import { replaceAuthSession } from "@/entities/auth";
import { saveStudyOperation as persistStudyOperation } from "@/pages/study-session/model/actions/saveStudyOperation";
import type { StudyOperation } from "@/pages/study-session/model/studyOperation";

import { editCard } from "@/entities/card";
import { cardStore } from "@/entities/card/model/store";
import { deckStore } from "@/entities/deck/model/store";
import { restoreStudySession } from "@/test/utils/entityFixtures";
import { createCard, createDeck } from "@/test/factories";

const connection = vi.hoisted(() => ({ db: undefined as unknown as Firestore }));
vi.mock("@/shared/firebase", async () => ({
  auth: { currentUser: { uid: "answer-owner" } },
  get db() {
    return connection.db;
  },
}));

const setDoc = (reference: DocumentReference, data: DocumentData) =>
  saveDocument(reference, { ...data, updatedAt: serverTimestamp() });
const updateDoc = (reference: DocumentReference, data: DocumentData) =>
  updateDocument(reference, { ...data, updatedAt: serverTimestamp() });

const uid = "answer-owner";
const sessionId = "session";
const deckId = "deck";
const cardIds = Array.from({ length: 10 }, (_, index) => `card-${String(index)}`);
const linkedToken = { firebase: { sign_in_provider: "google.com", identities: {} } } as const;
const sessionData = () => ({
  uid,
  deckId,
  cardOrderIds: cardIds,
  currentIndex: 0,
  startedAt: Timestamp.fromMillis(1000),
  lastStudiedAt: 1000,
  endedAt: null,
  endReason: null,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});
function operation(overrides: Partial<StudyOperation> = {}): StudyOperation {
  const rating = "rating" in overrides ? overrides.rating : "good";
  const fsrs =
    rating === undefined
      ? undefined
      : calculateFsrsState(
          getCards().find((card) => card.id === (overrides.cardId ?? "card-0"))?.fsrs ?? null,
          rating,
          overrides.answeredAt ?? 2000
        );
  return {
    id: crypto.randomUUID(),
    uid,
    sessionId,
    deckId,
    cardId: "card-0",
    currentIndex: 0,
    cardCount: cardIds.length,
    answeredAt: 2000,
    rating: "good",
    ...(fsrs === undefined ? {} : { fsrs }),
    ...overrides,
  };
}
async function saveStudyOperation(input: StudyOperation) {
  const saved = (await getDoc(doc(connection.db, "studySession", input.sessionId))).data();
  const session = {
    sessionId: input.sessionId,
    deckId: input.deckId,
    currentIndex: saved?.currentIndex ?? 0,
    cardOrderIds: cardIds,
    lastStudiedAt: 0,
    remote: { uid: input.uid, startedAt: 1000 },
  };
  restoreStudySession(session);
  const result = await persistStudyOperation(input, session);
  await waitForPendingWrites(connection.db);
  return result;
}
const answerData = () => ({
  uid,
  sessionId,
  deckId,
  cardId: cardIds[0],
  answer: { type: "rating", rating: "good" },
  answeredAt: Timestamp.fromMillis(2000),
  createdAt: Timestamp.fromMillis(2000),
  updatedAt: Timestamp.fromMillis(2000),
});

describe("StudyAnswer persistence and access [STUDY-ACTIONS-01] [STUDY-ACTIONS-02] [STUDY-ACTIONS-03] [STUDY-ACTIONS-05 STUDY-ACTIONS-12 STUDY-ACTIONS-14]", () => {
  let environment: RulesTestEnvironment;
  let stopStates: () => void = () => undefined;
  afterEach(() => {
    stopStates();
    clearRemoteCards();
  });
  beforeAll(async () => {
    // Given: Establish the shared setup used by the following cases.
    environment = await initializeTestEnvironment({
      projectId: "test-study-answer",
      firestore: {
        rules: fs.readFileSync("firestore.rules", "utf8"),
        host: import.meta.env.VITE_DB_HOST,
        port: Number(import.meta.env.VITE_DB_PORT),
      },
    });
    connection.db = environment.authenticatedContext(uid, linkedToken).firestore() as unknown as Firestore;
  });
  beforeEach(async () => {
    // Given: Reset authentication and data. Seed the owner's Deck, ten Cards and session, then subscribe to Cards.
    await environment.clearFirestore();
    cardStore.setState({ cardsById: Object.fromEntries(cardIds.map((id) => [id, createCard({ id, deckId, uid })])) });
    deckStore.setState({ remoteDecks: [createDeck({ id: deckId, uid })] });
    replaceAuthSession({ status: "authenticated", uid, isAnonymous: false, displayName: null });
    await setDoc(doc(connection.db, "deck", deckId), {
      uid,
      name: "Deck",
      category: "",
      convertToBr: false,
      createdAt: 0,
      deletedAt: null,
    });
    await Promise.all(
      cardIds.map((id) =>
        setDoc(doc(connection.db, "card", id), {
          ...createCard({ id, uid, deckId }),
        })
      )
    );
    await setDoc(doc(connection.db, "studySession", sessionId), sessionData());
    // The emulator reset does not clear this client's cache between examples.
    await getDocs(query(collection(connection.db, "card"), where("uid", "==", uid)));
    await new Promise<void>((resolve, reject) => {
      stopStates = subscribeCards(uid, reject, resolve);
    });
  });
  afterAll(async () => {
    await environment.cleanup();
  });

  const stateReference = (cardId = "card-0") => doc(connection.db, "card", cardId);
  const hasState = async (cardId = "card-0") =>
    (await getDocs(query(collection(connection.db, "card"), where("uid", "==", uid)))).docs.some(
      (document) => document.id === cardId && document.data().fsrs !== null
    );
  const answers = () => getDocs(query(collection(connection.db, "studyAnswer"), where("uid", "==", uid)));

  // @document integration/firestore/study-answer Study Answer Firestore Integration | Check recorded answers, learning state and session progress, including partial write failures. [STUDY-ACTIONS-01](../../e2e/study-actions.md#study-actions-01) [STUDY-SESSION-03](../../e2e/study-session.md#study-session-03) [AGENTS](./AGENTS.md#共通前提)
  // @case FIRESTORE-STUDY-ANSWER-01 study-answer 1 batch normal
  // @title Save each recall grade with an answer, FSRS, and one session advance
  it.each(["again", "hard", "good", "easy"] as const)(
    "[FIRESTORE-STUDY-ANSWER-01] records %s with progress and one advance",
    async (rating) => {
      // Given: The owner has an active session at its first Card. Independent inputs grade that Card again, hard, good, or easy.
      const input = operation({ rating });
      // When: Save the operation using the selected again, hard, good, or easy grade.
      const result = await saveStudyOperation(input);
      // Then: One answer is recorded and progress advances once.
      expect(result.session.currentIndex).toBe(1);
      const answer = (await getDoc(doc(connection.db, "studyAnswer", input.id))).data();
      expect(answer).toEqual({
        uid,
        sessionId,
        deckId,
        cardId: input.cardId,
        answer: { type: "rating", rating },
        answeredAt: Timestamp.fromMillis(input.answeredAt),
        createdAt: expect.any(Timestamp),
        updatedAt: expect.any(Timestamp),
      });
      expect(answer?.createdAt).toEqual(answer?.answeredAt);
      expect((await getDoc(stateReference(input.cardId))).data()).toMatchObject({
        createdAt: 0,
        updatedAt: expect.any(Timestamp),
        fsrs: input.fsrs,
      });
      expect((await getDoc(doc(connection.db, "card", input.cardId))).data()?.updatedAt).toBeInstanceOf(Timestamp);
      expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()?.currentIndex).toBe(1);
    }
  );

  // @case FIRESTORE-STUDY-ANSWER-02 study-answer 2 batch error
  it("[FIRESTORE-STUDY-ANSWER-02] rejects stale positions without another answer", async () => {
    // Given: Save this operation once so its original session position is stale.
    const input = operation();
    await saveStudyOperation(input);
    // When: Retry the same saved operation inside the rejection assertion.
    // Then: Reject the stale position without adding an answer or increasing FSRS reps.
    await expect(saveStudyOperation(input)).rejects.toThrow("session does not match");
    expect((await answers()).size).toBe(1);
    expect((await getDoc(stateReference(input.cardId))).data()?.fsrs.reps).toBe(1);
  });

  // @case FIRESTORE-STUDY-ANSWER-03 study-answer 3 batch normal
  it("[FIRESTORE-STUDY-ANSWER-03] preserves Card content and creation time when rating", async () => {
    // Given: An existing card has saved content and a creation timestamp.
    const input = operation();
    await updateDoc(doc(connection.db, "card", input.cardId), { frontText: "Edited", updatedAt: 500 });
    const before = (await getDoc(doc(connection.db, "card", input.cardId))).data();
    // When: Grade it.
    await saveStudyOperation(input);
    // Then: Study state changes but content and creation time remain intact.
    expect((await getDoc(doc(connection.db, "card", input.cardId))).data()).toEqual({
      ...before,
      fsrs: input.fsrs,
      updatedAt: expect.any(Timestamp),
    });
    expect((await getDoc(stateReference())).data()?.createdAt).toBe(0);
  });

  // @case FIRESTORE-STUDY-ANSWER-04 study-answer 4 batch normal
  // @related [FIRESTORE-STUDY-ANSWER-09](#firestore-study-answer-09) [FIRESTORE-STUDY-ANSWER-10](#firestore-study-answer-10)
  it("[FIRESTORE-STUDY-ANSWER-04] records ten answers and completes", async () => {
    // Given: beforeEach provides the owner's ten-Card session at position zero.
    let final = operation();
    // When: Answer all ten Cards in order with their corresponding positions and answer times.
    for (const [index, cardId] of cardIds.entries()) {
      final = operation({ cardId, currentIndex: index, answeredAt: 2000 + index });
      await saveStudyOperation(final);
    }
    // Then: Ten answers exist and the session is complete.
    expect((await answers()).size).toBe(10);
    expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()).toMatchObject({
      currentIndex: 9,
      endReason: "completed",
      endedAt: expect.any(Timestamp),
    });
    expect((await answers()).size).toBe(10);
  });

  // @case FIRESTORE-STUDY-ANSWER-05 study-answer 5 batch normal
  it("[FIRESTORE-STUDY-ANSWER-05] preserves answers across abandonment and restart", async () => {
    // Given: Save the first answer, abandon its session and prepare a new session with the same Cards.
    const first = operation();
    await saveStudyOperation(first);
    await updateDoc(doc(connection.db, "studySession", sessionId), {
      endReason: "abandoned",
      endedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const nextSessionId = "next-session";
    await setDoc(doc(connection.db, "studySession", nextSessionId), sessionData());
    // When: Answer the same Card in the new session using its previously saved FSRS.
    await saveStudyOperation(
      operation({
        sessionId: nextSessionId,
      })
    );
    // Then: Previous answers are retained.
    expect((await answers()).size).toBe(2);
    expect((await getDoc(stateReference(first.cardId))).data()?.fsrs.reps).toBe(2);
  });

  // @case FIRESTORE-STUDY-ANSWER-06 study-answer 6 batch both
  it("[FIRESTORE-STUDY-ANSWER-06] skips without a state or answer", async () => {
    // Given: The current card has a following card.
    // When: Skip the current card.
    await saveStudyOperation(operation({ rating: undefined }));
    // Then: Progress advances without an answer or a learning-state change.
    expect((await answers()).size).toBe(0);
    expect(await hasState()).toBe(false);
    expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()?.currentIndex).toBe(1);
    // When: Try rating from the position that preceded the skip.
    // Then: Reject the stale operation.
    await expect(saveStudyOperation(operation())).rejects.toBeDefined();
  });

  // @case FIRESTORE-STUDY-ANSWER-07 study-answer 7 batch normal
  it("[FIRESTORE-STUDY-ANSWER-07] completes a final skip without an answer", async () => {
    // Given: Only the last card remains.
    await updateDoc(doc(connection.db, "studySession", sessionId), { currentIndex: 9 });
    const input = operation({ cardId: "card-9", currentIndex: 9, rating: undefined });
    // When: Skip it.
    await saveStudyOperation(input);
    // Then: Study ends without a new answer.
    expect((await answers()).size).toBe(0);
    expect(await hasState("card-9")).toBe(false);
    expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()?.endReason).toBe("completed");
  });

  // @case FIRESTORE-STUDY-ANSWER-08 study-answer 8 write normal
  it("[FIRESTORE-STUDY-ANSWER-08] saves despite an offline browser flag", async () => {
    // Given: The browser reports offline but the storage connection is available.
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    try {
      // When: Save a rating.
      await saveStudyOperation(operation());
    } finally {
      online.mockRestore();
    }
    // Then: Save one answer despite the browser's offline flag.
    expect((await answers()).size).toBe(1);
  });

  // @case FIRESTORE-STUDY-ANSWER-09 study-answer 9 batch error
  it("[FIRESTORE-STUDY-ANSWER-09] preserves earlier writes when session saving fails and rejects changed authentication", async () => {
    // Given: Earlier writes can succeed before a session save fails.
    const input = operation({ sessionId: "not-saved" });
    const session = {
      sessionId: input.sessionId,
      deckId,
      currentIndex: 0,
      cardOrderIds: cardIds,
      lastStudiedAt: 1000,
      remote: { uid, startedAt: 1000 },
    };
    restoreStudySession(session);
    // When: Persist an operation for the locally restored but missing remote session.
    // Then: Report the failure while retaining the successful Card and answer writes.
    await expect(persistStudyOperation(input, session)).rejects.toBeDefined();
    expect((await getDoc(stateReference())).data()?.fsrs).toEqual(input.fsrs);
    expect((await getDoc(doc(connection.db, "studyAnswer", input.id))).data()?.sessionId).toBe("not-saved");
    await environment.withSecurityRulesDisabled(async (context) => {
      expect((await getDoc(doc(context.firestore(), "studySession", "not-saved"))).exists()).toBe(false);
    });
    expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()?.currentIndex).toBe(0);
    // When: Switch the authenticated owner and attempt the previous owner's operation.
    replaceAuthSession({ status: "authenticated", uid: "other-user", isAnonymous: false, displayName: null });
    // Then: Completed writes persist and the foreign operation is refused.
    await expect(saveStudyOperation(operation())).rejects.toThrow("user changed");
    expect((await answers()).size).toBe(1);
    expect(await hasState()).toBe(true);
  });

  // @case FIRESTORE-STUDY-ANSWER-10 study-answer 10 batch error
  it("[FIRESTORE-STUDY-ANSWER-10] keeps the answer and position when the Card write is denied", async () => {
    // Given: A card write is denied.
    const input = operation();
    await environment.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), "deck", deckId), { uid: "another-owner" });
    });
    // When: Save the operation after the parent Deck's owner has changed.
    // Then: Reject the Card write while retaining its answer and advanced session position.
    await expect(saveStudyOperation(input)).rejects.toMatchObject({ code: "permission-denied" });
    expect((await answers()).size).toBe(1);
    expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()?.currentIndex).toBe(1);
    expect(await hasState(input.cardId)).toBe(false);
    // When: Restore the parent owner and retry the same operation.
    await environment.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), "deck", deckId), { uid });
    });
    // Then: Reject its stale session position without adding another answer.
    await expect(saveStudyOperation(input)).rejects.toThrow("session does not match");
    expect((await getDoc(doc(connection.db, "studyAnswer", input.id))).data()?.answeredAt).toEqual(
      Timestamp.fromMillis(2000)
    );
  });

  // @case FIRESTORE-STUDY-ANSWER-11 study-answer 11 read both
  // @title Query answers by session, Card, or Deck with required owner scoping
  it.each(["sessionId", "cardId", "deckId"] as const)("[FIRESTORE-STUDY-ANSWER-11] queries by %s", async (field) => {
    // Given: The owner has one saved answer. Independent queries filter its sessionId, cardId, or deckId. Card and Deck queries also order answeredAt descending.
    const input = operation();
    await saveStudyOperation(input);
    const constraints: QueryConstraint[] = [where("uid", "==", uid), where(field, "==", input[field])];
    if (field !== "sessionId") constraints.push(orderBy("answeredAt", "desc"));
    // When: Query answers with uid equal to the owner and the selected sessionId, cardId, or deckId equal to the saved answer's value.
    const result = await assertSucceeds(getDocs(query(collection(connection.db, "studyAnswer"), ...constraints)));
    // Then: The authorized query returns exactly the saved answer ID.
    expect(result.docs.map(({ id }) => id)).toEqual([input.id]);
    // When: Attempt the same field query without its required owner constraint.
    // Then: Rules reject the query without the required owner constraint.
    await assertFails(getDocs(query(collection(connection.db, "studyAnswer"), where(field, "==", input[field]))));
  });

  // @case FIRESTORE-STUDY-ANSWER-12 study-answer 12 write error
  it("[FIRESTORE-STUDY-ANSWER-12] rejects an answer owned by another UID", async () => {
    // Given: The submitted answer belongs to another UID.
    // When: Attempt to create it.
    // Then: The write is refused.
    await assertFails(setDoc(doc(collection(connection.db, "studyAnswer")), { ...answerData(), uid: "other" }));
    expect((await answers()).size).toBe(0);
  });

  // @case FIRESTORE-STUDY-ANSWER-13 study-answer 13 write normal
  // @related [FIRESTORE-RULES-STUDY-ANSWER-06](./rules-study-answer.md#firestore-rules-study-answer-06)
  it("[FIRESTORE-STUDY-ANSWER-13] leaves answer references to the application", async () => {
    // Given: Prepare a valid answer that references a missing session and Card.
    const reference = doc(collection(connection.db, "studyAnswer"));
    const data = { ...answerData(), sessionId: "missing", cardId: "missing" };
    // When: Create it directly through the SDK.
    // Then: Rules permit it and the saved values match the input.
    await assertSucceeds(setDoc(reference, data));
    expect((await getDoc(reference)).data()).toEqual({ ...data, updatedAt: expect.any(Timestamp) });
  });

  // @case FIRESTORE-STUDY-ANSWER-14 study-answer 14 write normal
  it("[FIRESTORE-STUDY-ANSWER-14] allows standalone answers without transitions", async () => {
    // Given: The current owner supplies an independent answer.
    // When: Create it without changing a session.
    // Then: The write is allowed.
    await assertSucceeds(setDoc(doc(collection(connection.db, "studyAnswer")), answerData()));
    expect((await answers()).size).toBe(1);
    expect(await hasState()).toBe(false);
    expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()?.currentIndex).toBe(0);
  });

  // @case FIRESTORE-STUDY-ANSWER-15 study-answer 15 batch normal
  // @title Persist the calculated FSRS state for every supported recall grade
  it.each(["again", "hard", "good", "easy"] as const)(
    "[FIRESTORE-STUDY-ANSWER-15] records valid FSRS state for %s",
    async (rating) => {
      // Given: An owned unrated Card is ready for independent again, hard, good, and easy rating inputs.
      const input = operation({ rating });
      // When: Save each selected rating through the application operation.
      await saveStudyOperation(input);
      const saved = parseCardDocument(stateReference().id, (await getDoc(stateReference())).data());
      // Then: The persisted FSRS exactly matches the operation's calculated state and records one review.
      expect(saved.fsrs).toEqual(input.fsrs);
      expect(saved.fsrs?.reps).toBe(1);
    }
  );

  // @case FIRESTORE-STUDY-ANSWER-16 study-answer 16 write both
  it("[FIRESTORE-STUDY-ANSWER-16] rejects session ownership changes and reopening an ended session", async () => {
    // Given: A linked owner has an existing session from the shared setup.
    const reference = doc(connection.db, "studySession", sessionId);
    // When: Attempt to transfer its ownership to another UID.
    // Then: Rules reject the ownership change.
    await assertFails(updateDoc(reference, { uid: "other" }));
    // When: Mark the owned session complete at index one with its end time through the SDK.
    // Then: Rules allow the owner's completion write.
    await assertSucceeds(updateDoc(reference, { currentIndex: 1, endReason: "completed", endedAt: serverTimestamp() }));
    // When: Return the completed session to the first Card as an active run.
    // Then: Rules reject reopening it.
    await assertFails(updateDoc(reference, { currentIndex: 0, endReason: null, endedAt: null }));
    const otherDb = environment.authenticatedContext("other", linkedToken).firestore();
    // When: A different linked account attempts to change the session position.
    // Then: Rules reject the foreign account's update.
    await assertFails(updateDoc(doc(otherDb, "studySession", sessionId), { currentIndex: 1 }));
    // When: The owner attempts to delete the session document.
    // Then: Rules reject physical deletion.
    await assertFails(deleteDoc(reference));
  });

  // @case FIRESTORE-STUDY-ANSWER-17 study-answer 17 write error
  it("[FIRESTORE-STUDY-ANSWER-17] denies answer updates, overwrites and deletion", async () => {
    // Given: The owner has saved an immutable answer document.
    const input = operation();
    await saveStudyOperation(input);
    const reference = doc(connection.db, "studyAnswer", input.id);
    // When: Attempt to change the recorded answer's rating.
    // Then: Rules reject the update.
    await assertFails(updateDoc(reference, { answer: { type: "rating", rating: "again" } }));
    // When: Attempt to overwrite the existing answer document.
    // Then: Rules reject the replacement.
    await assertFails(setDoc(reference, answerData()));
    // When: Attempt to delete the recorded answer document.
    // Then: Rules reject deletion.
    await assertFails(deleteDoc(reference));
  });

  // @case FIRESTORE-STUDY-ANSWER-18 study-answer 18 read error
  it("[FIRESTORE-STUDY-ANSWER-18] denies reading missing answer IDs", async () => {
    // Given: The requested answer does not exist.
    // When: Read its ID directly.
    // Then: The read is denied.
    await assertFails(getDoc(doc(connection.db, "studyAnswer", "missing-answer")));
  });

  // @case FIRESTORE-STUDY-ANSWER-19 study-answer 19 batch error
  // @title Deny private answer access by foreign, anonymous, and unauthenticated requesters
  it.each(["other-user", "anonymous", "unauthenticated"])(
    "[FIRESTORE-STUDY-ANSWER-19] denies answer reads, queries, and creation for %s",
    async (actor) => {
      // Given: An answer belongs to a linked owner and this row selects another user, the anonymous owner, or an unauthenticated caller.
      const input = operation();
      await saveStudyOperation(input);
      const db = (
        actor === "unauthenticated"
          ? environment.unauthenticatedContext()
          : environment.authenticatedContext(actor === "anonymous" ? uid : actor, {
              firebase: { sign_in_provider: actor === "anonymous" ? "anonymous" : "google.com", identities: {} },
            })
      ).firestore();
      // When: Read the existing answer directly by ID.
      // Then: Rules reject the unauthorized document read.
      await assertFails(getDoc(doc(db, "studyAnswer", input.id)));
      // When: Query the answer collection using the owner's UID.
      // Then: Rules reject the unauthorized collection query.
      await assertFails(getDocs(query(collection(db, "studyAnswer"), where("uid", "==", uid))));
      // When: Create a new answer document containing that owner's UID.
      // Then: Rules reject the unauthorized write.
      await assertFails(setDoc(doc(collection(db, "studyAnswer")), answerData()));
    }
  );
  // @case FIRESTORE-STUDY-ANSWER-20 study-answer 20 batch normal
  it("[FIRESTORE-STUDY-ANSWER-20] restores FSRS across edits and skips and advances it after another rating", async () => {
    // Given: The owner has an unrated Card and a valid first rating operation.
    const reference = doc(connection.db, "card", "card-0");
    await setDoc(reference, createCard({ id: "card-0", uid, deckId }));
    const input = operation();
    // When: Save the first rating and restore its Card document through persistence parsing.
    await saveStudyOperation(input);
    const data = (await getDoc(stateReference())).data();
    const restored = parseCardDocument(stateReference().id, data);
    // Then: The restored learning state matches the saved rating and produces the same next review calculation.
    expect(restored.fsrs).toEqual(input.fsrs);
    expect(calculateFsrsState(restored.fsrs, "good", 602_000)).toEqual(
      calculateFsrsState(input.fsrs ?? null, "good", 602_000)
    );
    // When: Edit the Card content, reset the session position, and skip the same Card.
    await editCard(uid, { id: "card-0", frontText: "Edited" });
    await updateDoc(doc(connection.db, "studySession", sessionId), { currentIndex: 0 });
    await saveStudyOperation(operation({ rating: undefined }));
    // Then: The saved learning state is unchanged and no second answer is recorded.
    expect((await getDoc(stateReference())).data()?.fsrs).toEqual(data?.fsrs);
    expect((await answers()).size).toBe(1);
    // When: Parse the saved Card with a malformed FSRS state.
    // Then: Reject the malformed state instead of restoring it.
    expect(() => parseCardDocument(stateReference().id, { ...data, fsrs: {} })).toThrow();
    // When: Reset the session and save another rating at time 602000.
    await updateDoc(doc(connection.db, "studySession", sessionId), { currentIndex: 0 });
    await saveStudyOperation(operation({ answeredAt: 602_000 }));
    // Then: The second rating increments reviews to two while preserving creation time and updating its modification timestamp.
    expect((await getDoc(stateReference())).data()).toMatchObject({
      createdAt: 0,
      updatedAt: expect.any(Timestamp),
      fsrs: { reps: 2 },
    });
  });
  // @case FIRESTORE-STUDY-ANSWER-21 study-answer 21 batch error
  // @title Reject negative, fractional, and out-of-range answer timestamps before persistence
  it.each([-1, 0.5, 253_402_300_800_000])(
    "[FIRESTORE-STUDY-ANSWER-21] rejects invalid answer time %s before saving",
    async (answeredAt) => {
      // Given: Independent answer inputs use answeredAt -1, 0.5, or 253402300800000 Unix milliseconds, covering a negative value, a fractional millisecond, and the excluded upper limit.
      const input = { ...operation(), answeredAt };
      // When: Submit the operation with the selected invalid answeredAt value.
      // Then: Reject validation before changing the Card, answer collection, or session.
      await expect(saveStudyOperation(input)).rejects.toBeDefined();
      expect((await getDoc(stateReference())).data()?.fsrs).toBeNull();
      expect((await answers()).size).toBe(0);
      expect((await getDoc(doc(connection.db, "studySession", sessionId))).data()?.currentIndex).toBe(0);
    }
  );
});
