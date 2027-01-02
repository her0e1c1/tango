/**
 * @file Verifies the Firestore security-rule contract with automated examples.
 * The examples make the expected behavior concrete with cases such as "should read a deck",
 * "should create a deck", "should update a deck".
 */

import { it, expect, describe, beforeEach, beforeAll, afterAll } from "vitest";
import * as fs from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  setDoc as saveDocument,
  type DocumentReference,
  type DocumentData,
  writeBatch,
  doc,
  getDoc,
  updateDoc as updateDocument,
  deleteDoc,
  deleteField,
  serverTimestamp,
  Timestamp,
  collection as firestoreCollection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import * as Uuid from "uuid";

const uuid = Uuid.v4;
const validFsrs = {
  state: "review",
  difficulty: 5,
  stability: 1,
  dueAt: 86402000,
  lastReviewedAt: 2000,
  reps: 1,
  lapses: 0,
  learningSteps: 0,
  scheduledDays: 1,
};

// Fields the application writers always save, so that writes fail only for the condition a case varies.
const deckFields = { name: "Deck", category: "", convertToBr: false, createdAt: 0, deletedAt: null };
const cardFields = {
  frontText: "Front",
  backText: "Back",
  tags: [],
  uniqueKey: "",
  fsrs: null,
  createdAt: 0,
  deletedAt: null,
};
const savedFields: Record<string, object> = { deck: deckFields, card: cardFields };

const setDoc = (reference: DocumentReference, data: DocumentData) =>
  saveDocument(reference, { ...data, updatedAt: serverTimestamp() });
const updateDoc = (reference: DocumentReference, data: DocumentData) =>
  updateDocument(reference, { ...data, updatedAt: serverTimestamp() });

describe("Firestore ownership and guest write restrictions", () => {
  let testEnv: RulesTestEnvironment;

  // Seeds a saved document; Decks and Cards start from complete fields that `data` overrides.
  const createData = async (path: string, id: string, data: object) => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, path, id), { ...savedFields[path], ...data });
    });
  };

  const ownerDb = () =>
    testEnv.authenticatedContext("uid", { firebase: { sign_in_provider: "google.com", identities: {} } }).firestore();

  beforeAll(async () => {
    // Given: Load the actual repository Rules in the isolated test-rule emulator project.
    testEnv = await initializeTestEnvironment({
      projectId: "test-rule",
      firestore: {
        rules: fs.readFileSync("./firestore.rules", "utf8"),
        host: import.meta.env.VITE_DB_HOST,
        port: Number.parseInt(import.meta.env.VITE_DB_PORT, 10),
      },
    });
  });

  beforeEach(async () => {
    // Isolate each case from documents written by previous tests.
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  describe("StudySession", () => {
    const sessionData = () => ({
      uid: "uid",
      deckId: "public-deck",
      cardOrderIds: ["first", "second"],
      currentIndex: 0,
      startedAt: Timestamp.fromMillis(1000),
      lastStudiedAt: 1000,
      endedAt: null,
      endReason: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // @case FIRESTORE-RULES-STUDY-SESSION-01 rules-study-session 1 batch normal
    // @title Allow owner session creation, reads, progress, and completion
    it("[FIRESTORE-RULES-STUDY-SESSION-01] allows the owner to create, resume and complete a private session", async () => {
      // Given: The non-anonymous requester uid has a new session ID and two ordered Cards.
      const db = ownerDb();
      const reference = doc(db, "studySession", uuid());
      // When: Create a private session owned by uid.
      // Then: Rules accept owner session creation.
      await assertSucceeds(setDoc(reference, sessionData()));
      // When: Read the created session by document ID.
      // Then: Rules allow the owner document read.
      await assertSucceeds(getDoc(reference));
      // When: Query sessions restricted to owner uid.
      // Then: Rules allow the owner-scoped query.
      await assertSucceeds(getDocs(query(firestoreCollection(db, "studySession"), where("uid", "==", "uid"))));
      // When: Advance the session to its second Card.
      // Then: Rules accept the owner progress update.
      await assertSucceeds(updateDoc(reference, { currentIndex: 1, updatedAt: serverTimestamp() }));
      // When: Mark the session completed with an end timestamp.
      // Then: Rules accept the owner completion update.
      await assertSucceeds(
        updateDoc(reference, { endReason: "completed", endedAt: serverTimestamp(), updatedAt: serverTimestamp() })
      );
    });

    // @case FIRESTORE-RULES-STUDY-SESSION-02 rules-study-session 2 batch error
    // @title Deny guest and foreign access to a session under a Deck with legacy isPublic
    it.each(["other-user", "anonymous", "unauthenticated"])(
      "[FIRESTORE-RULES-STUDY-SESSION-02] denies %s access even when the Deck has legacy isPublic: true",
      async (actor) => {
        // Given: An owner uid session refers to a Deck that keeps legacy isPublic: true. Rows use another account, an anonymous account with uid, or an unauthenticated visitor.
        const id = uuid();
        await createData("deck", "public-deck", { uid: "uid", isPublic: true });
        await createData("studySession", id, sessionData());
        const db =
          actor === "unauthenticated"
            ? testEnv.unauthenticatedContext().firestore()
            : testEnv
                .authenticatedContext(actor === "anonymous" ? "uid" : actor, {
                  firebase: { sign_in_provider: actor === "anonymous" ? "anonymous" : "google.com", identities: {} },
                })
                .firestore();
        const reference = doc(db, "studySession", id);
        // When: Read the private session by ID.
        // Then: Rules deny the session read.
        await assertFails(getDoc(reference));
        // When: Query sessions belonging to uid.
        // Then: Rules deny the private owner-scope query.
        await assertFails(getDocs(query(firestoreCollection(db, "studySession"), where("uid", "==", "uid"))));
        // When: Create a new session claiming uid.
        // Then: Rules deny creation for the requester.
        await assertFails(setDoc(doc(db, "studySession", uuid()), sessionData()));
        // When: Update the existing session position.
        // Then: Rules deny the progress update.
        await assertFails(updateDoc(reference, { currentIndex: 1, updatedAt: serverTimestamp() }));
        // When: Physically delete the existing session.
        // Then: Rules deny physical deletion.
        await assertFails(deleteDoc(reference));
      }
    );

    // @case FIRESTORE-RULES-STUDY-SESSION-03 rules-study-session 3 write error
    // @title Deny owner session transfer and physical deletion
    it("[FIRESTORE-RULES-STUDY-SESSION-03] rejects ownership changes and deletion", async () => {
      // Given: The non-anonymous owner has created a session.
      const reference = doc(ownerDb(), "studySession", uuid());
      await setDoc(reference, sessionData());
      // When: Change the session UID to another-user.
      // Then: Rules reject ownership transfer.
      await assertFails(updateDoc(reference, { uid: "another-user", updatedAt: serverTimestamp() }));
      // When: Physically delete the owned session.
      // Then: Rules reject physical deletion even by the owner.
      await assertFails(deleteDoc(reference));
    });

    // @case FIRESTORE-RULES-STUDY-SESSION-05 rules-study-session 5 write error
    // @title Deny malformed sessions and updates that change the studied Cards
    it("[FIRESTORE-RULES-STUDY-SESSION-05] rejects malformed sessions and updates that change the studied Cards", async () => {
      // Given: The owner has an active two-Card session.
      const db = ownerDb();
      const reference = doc(db, "studySession", uuid());
      await setDoc(reference, sessionData());
      // When: Create a session missing its study fields, with an unknown field, or ended without endedAt.
      // Then: Rules reject each create.
      await assertFails(setDoc(doc(db, "studySession", uuid()), { uid: "uid" }));
      await assertFails(setDoc(doc(db, "studySession", uuid()), { ...sessionData(), extra: true }));
      await assertFails(setDoc(doc(db, "studySession", uuid()), { ...sessionData(), endReason: "completed" }));
      // When: Change the Deck, the Card order, the creation time, or move the index outside the order.
      // Then: Rules reject each update.
      for (const fields of [
        { deckId: "other-deck" },
        { cardOrderIds: ["second", "first"] },
        { createdAt: Timestamp.fromMillis(1) },
        { currentIndex: -5 },
        { currentIndex: 2 },
        { currentIndex: 0.5 },
      ])
        await assertFails(updateDoc(reference, fields));
      // When: Advance to the second Card as the control.
      // Then: Rules permit the position update.
      await assertSucceeds(updateDoc(reference, { currentIndex: 1 }));
    });

    // @case FIRESTORE-RULES-STUDY-SESSION-06 rules-study-session 6 write error
    // @title Keep how and when an ended session ended
    it("[FIRESTORE-RULES-STUDY-SESSION-06] keeps the end reason and end time of an ended session", async () => {
      // Given: The owner has completed a two-Card session at 2000.
      const reference = doc(ownerDb(), "studySession", uuid());
      await setDoc(reference, sessionData());
      await updateDoc(reference, { endReason: "completed", endedAt: Timestamp.fromMillis(2000) });
      // When: Mark it abandoned at 3000, abandoned with the same end time, or completed again at 3000.
      // Then: Rules reject each update.
      for (const fields of [
        { endReason: "abandoned", endedAt: Timestamp.fromMillis(3000) },
        { endReason: "abandoned" },
        { endedAt: Timestamp.fromMillis(3000) },
      ])
        await assertFails(updateDoc(reference, fields));
      // When: Refresh only its last study time as the control.
      // Then: Rules permit the update, and the session stays completed at 2000.
      await assertSucceeds(updateDoc(reference, { lastStudiedAt: 4000 }));
      const saved = (await getDoc(reference)).data();
      expect(saved).toMatchObject({ endReason: "completed", endedAt: Timestamp.fromMillis(2000) });
    });
  });

  describe("Legacy public content", () => {
    // @case FIRESTORE-RULES-DECK-01 rules-deck 1 read error
    // @title Deny foreign and guest reads of Decks that keep legacy isPublic
    it.each(["other-user", "anonymous", "unauthenticated"])(
      "[FIRESTORE-RULES-DECK-01] rejects %s from reading a legacy public Deck",
      async (actor) => {
        // Given: Another owner has a deleted Deck and an active Deck that both keep legacy isPublic: true. Rows use a different account, an anonymous account, or no authentication.
        await createData("deck", "deleted", { uid: "owner", isPublic: true, deletedAt: 1000 });
        await createData("deck", "active", { uid: "owner", isPublic: true, deletedAt: null });
        const db =
          actor === "unauthenticated"
            ? testEnv.unauthenticatedContext().firestore()
            : testEnv
                .authenticatedContext(actor, {
                  firebase: { sign_in_provider: actor === "anonymous" ? "anonymous" : "google.com", identities: {} },
                })
                .firestore();
        // When: Read the Deck with deletedAt 1000.
        // Then: Rules deny access to the deleted Deck in every requester row.
        await assertFails(getDoc(doc(db, "deck", "deleted")));
        // When: Read the active Deck with legacy isPublic as the same requester.
        // Then: Rules deny access because legacy isPublic grants no read permission.
        await assertFails(getDoc(doc(db, "deck", "active")));
      }
    );

    // @case FIRESTORE-RULES-CARD-01 rules-card 1 read error
    // @title Deny foreign and guest reads of Cards under Decks that keep legacy isPublic
    it.each(["other-user", "anonymous", "unauthenticated"])(
      "[FIRESTORE-RULES-CARD-01] rejects %s from reading legacy public Card content",
      async (actor) => {
        // Given: Another owner has active and deleted Decks that keep legacy isPublic: true, an active child of the deleted Deck, and deleted and active children of the active Deck.
        await createData("deck", "deleted", { uid: "owner", isPublic: true, deletedAt: 1000 });
        await createData("deck", "active", { uid: "owner", isPublic: true, deletedAt: null });
        await createData("card", "child", { uid: "owner", deckId: "deleted", deletedAt: null });
        await createData("card", "deleted-card", { uid: "owner", deckId: "active", deletedAt: 1000 });
        await createData("card", "active-card", { uid: "owner", deckId: "active", deletedAt: null });
        const db =
          actor === "unauthenticated"
            ? testEnv.unauthenticatedContext().firestore()
            : testEnv
                .authenticatedContext(actor, {
                  firebase: { sign_in_provider: actor === "anonymous" ? "anonymous" : "google.com", identities: {} },
                })
                .firestore();
        // When: Read the active Card under the deleted Deck as another user, anonymous user, or signed-out visitor.
        // Then: Rules deny access to another owner's Card in every requester row.
        await assertFails(getDoc(doc(db, "card", "child")));
        // When: Read the deleted Card under the active Deck.
        // Then: Rules deny access to the deleted Card in every requester row.
        await assertFails(getDoc(doc(db, "card", "deleted-card")));
        // When: Read the active Card under the active Deck.
        // Then: Rules deny access because legacy isPublic grants no read permission.
        await assertFails(getDoc(doc(db, "card", "active-card")));
      }
    );
  });

  describe("Rating answer batches", () => {
    const answer = (cardId = "first") => ({
      uid: "owner",
      sessionId: "session",
      deckId: "deck",
      cardId,
      answer: { type: "rating", rating: "good" },
      answeredAt: Timestamp.fromMillis(2000),
      createdAt: Timestamp.fromMillis(2000),
      updatedAt: serverTimestamp(),
    });
    const ownerDb = () =>
      testEnv
        .authenticatedContext("owner", { firebase: { sign_in_provider: "google.com", identities: {} } })
        .firestore();
    beforeEach(async () => {
      // Given: Seed the owner's private Deck, two active Cards, and an unfinished ordered session.
      await createData("deck", "deck", { uid: "owner", isPublic: false });
      for (const id of ["first", "last"]) await createData("card", id, { uid: "owner", deckId: "deck" });
      await createData("studySession", "session", {
        uid: "owner",
        deckId: "deck",
        cardOrderIds: ["first", "last"],
        currentIndex: 0,
        startedAt: Timestamp.fromMillis(1000),
        lastStudiedAt: 1000,
        endReason: null,
        endedAt: null,
        createdAt: Timestamp.fromMillis(1000),
      });
    });
    // @case FIRESTORE-RULES-STUDY-ANSWER-01 rules-study-answer 1 batch normal
    // @title Allow atomic first and final owner answer batches
    it("[FIRESTORE-RULES-STUDY-ANSWER-01] accepts the first and final answer with atomic state and session updates", async () => {
      // Given: The non-anonymous owner will answer both Cards in order.
      const db = ownerDb();
      for (const [index, cardId] of ["first", "last"].entries()) {
        // Given: Prepare the current Card answer, FSRS, and session update. The final iteration also supplies completion metadata.
        const batch = writeBatch(db);
        batch.set(doc(db, "studyAnswer", `session-${String(index)}`), answer(cardId));
        batch.update(doc(db, "card", cardId), { fsrs: validFsrs, updatedAt: serverTimestamp() });
        batch.update(doc(db, "studySession", "session"), {
          currentIndex: 1,
          ...(index === 1 ? { endReason: "completed", endedAt: Timestamp.fromMillis(2000) } : {}),
          updatedAt: serverTimestamp(),
        });
        // When: Commit the first or final Card answer, FSRS, and session changes in one batch.
        // Then: Rules accept each complete owner batch, including final-session completion.
        await assertSucceeds(batch.commit());
        // When: Read the answer saved by that batch as its owner.
        // Then: Rules allow the owner to read the newly saved answer.
        await assertSucceeds(getDoc(doc(db, "studyAnswer", `session-${String(index)}`)));
      }
    });
    // @case FIRESTORE-RULES-STUDY-ANSWER-02 rules-study-answer 2 write normal
    // @title Allow owner answer creation independently of application sequencing
    it("[FIRESTORE-RULES-STUDY-ANSWER-02] leaves answer sequencing to the application", async () => {
      // Given: The owner is still on the first Card.
      const db = ownerDb();
      // When: Create a standalone answer for the final Card without updating session progress.
      // Then: Rules accept the standalone owner answer without enforcing Card order.
      await assertSucceeds(setDoc(doc(db, "studyAnswer", "standalone"), answer("last")));
      // Given: Mark the session completed before preparing another standalone answer.
      await updateDoc(doc(db, "studySession", "session"), {
        endReason: "completed",
        endedAt: Timestamp.fromMillis(3000),
      });
      // When: Create another final-Card answer under a different answer ID.
      // Then: Rules accept the additional owner answer after session completion.
      await assertSucceeds(setDoc(doc(db, "studyAnswer", "another-id"), answer("last")));
    });
    // @case FIRESTORE-RULES-STUDY-ANSWER-03 rules-study-answer 3 write error
    // @title Deny saved answer updates and physical deletion
    it("[FIRESTORE-RULES-STUDY-ANSWER-03] forbids rewriting or deleting answer history", async () => {
      // Given: An answer belonging to the non-anonymous owner already exists.
      const db = ownerDb();
      await createData("studyAnswer", "saved", answer());
      // When: Change the saved answer rating to again.
      // Then: Rules reject updates to existing answer history.
      await assertFails(updateDoc(doc(db, "studyAnswer", "saved"), { answer: { type: "rating", rating: "again" } }));
      // When: Physically delete the saved answer.
      // Then: Rules reject physical deletion of answer history.
      await assertFails(deleteDoc(doc(db, "studyAnswer", "saved")));
    });
    // @case FIRESTORE-RULES-STUDY-ANSWER-04 rules-study-answer 4 batch error
    // @title Deny foreign and anonymous answer reads and batches
    it.each(["other-user", "anonymous"])(
      "[FIRESTORE-RULES-STUDY-ANSWER-04] rejects %s reads and answer batches",
      async (actor) => {
        // Given: The Deck, Cards, session, and saved answer belong to owner. Rows use another account or an anonymous account with owner UID.
        await createData("studyAnswer", "saved", answer());
        const db = testEnv
          .authenticatedContext(actor === "anonymous" ? "owner" : actor, {
            firebase: { sign_in_provider: actor === "anonymous" ? "anonymous" : "google.com", identities: {} },
          })
          .firestore();
        // When: Read the existing private answer.
        // Then: Rules deny the private answer read.
        await assertFails(getDoc(doc(db, "studyAnswer", "saved")));
        // Given: Prepare an answer batch that also modifies Card FSRS and session position.
        const answerBatch = (client: typeof db) => {
          const batch = writeBatch(client);
          batch.set(doc(client, "studyAnswer", "new"), answer());
          batch.update(doc(client, "card", "first"), { fsrs: validFsrs, updatedAt: serverTimestamp() });
          batch.update(doc(client, "studySession", "session"), { currentIndex: 1, updatedAt: serverTimestamp() });
          return batch;
        };
        // When: Commit the prepared batch as the foreign or anonymous requester.
        // Then: Rules reject the complete answer batch in both requester rows.
        await assertFails(answerBatch(db).commit());
        // When: The non-anonymous owner commits the same batch.
        // Then: Rules accept it, so only the requester caused the rejection.
        await assertSucceeds(answerBatch(ownerDb()).commit());
      }
    );
    // @case FIRESTORE-RULES-STUDY-ANSWER-06 rules-study-answer 6 write error
    // @title Deny malformed answer creation
    it("[FIRESTORE-RULES-STUDY-ANSWER-06] rejects malformed answers", async () => {
      // Given: The owner can create answers.
      const db = ownerDb();
      // When: Create an answer with missing or unknown fields, an unknown rating or type, a text time, or an empty Card ID.
      // Then: Rules reject each create.
      for (const data of [
        { uid: "owner", extra: true },
        { ...answer(), extra: true },
        { ...answer(), answer: { type: "rating", rating: "perfect" } },
        { ...answer(), answer: { type: "text", rating: "good" } },
        { ...answer(), answeredAt: "2000" },
        { ...answer(), cardId: "" },
      ])
        await assertFails(setDoc(doc(db, "studyAnswer", uuid()), data));
      // When: Create a valid answer as the control.
      // Then: Rules permit it.
      await assertSucceeds(setDoc(doc(db, "studyAnswer", uuid()), answer()));
    });
  });

  describe("authenticated context", () => {
    let db: firebase.default.firestore.Firestore;

    beforeEach(() => {
      // Given: Authenticate the Rules-enabled client as owner uid through google.com.
      db = testEnv
        .authenticatedContext("uid", { firebase: { sign_in_provider: "google.com", identities: {} } })
        .firestore();
    });

    describe("deck", () => {
      // @case FIRESTORE-RULES-DECK-02 rules-deck 2 read normal
      // @title Allow Deck reads by the non-anonymous owner
      it.each([null, 1000])("[FIRESTORE-RULES-DECK-02] should read an owned deck (deletedAt=%s)", async (deletedAt) => {
        // Given: The requester is the non-anonymous owner. An existing Deck belongs to uid. Independent rows use active and logically deleted states.
        const id = uuid();
        await createData("deck", id, { uid: "uid", isPublic: false, deletedAt });
        // When: Read the Deck document through the Rules-enabled SDK.
        // Then: Rules authorize this Deck read request.
        await assertSucceeds(getDoc(doc(db, "deck", id)));
      });

      // @case FIRESTORE-RULES-DECK-03 rules-deck 3 write normal
      // @title Allow Deck creation by the non-anonymous owner
      it("[FIRESTORE-RULES-DECK-03] should create a deck", async () => {
        // Given: The requester is the non-anonymous owner. The proposed Deck document claims owner uid.
        const id = uuid();
        // When: Create the Deck document through the Rules-enabled SDK.
        // Then: Rules authorize this Deck create request.
        await assertSucceeds(setDoc(doc(db, "deck", id), { ...deckFields, uid: "uid" }));
      });

      // @case FIRESTORE-RULES-DECK-04 rules-deck 4 write normal
      // @title Allow Deck updates by the non-anonymous owner
      it("[FIRESTORE-RULES-DECK-04] should update a deck", async () => {
        // Given: The requester is the non-anonymous owner. An existing Deck belongs to uid.
        const id = uuid();
        await createData("deck", id, { uid: "uid" });
        // When: Update the Deck document with the supplied name change.
        // Then: Rules authorize this Deck update request.
        await assertSucceeds(updateDoc(doc(db, "deck", id), { uid: "uid", name: "update" }));
      });

      // @case FIRESTORE-RULES-DECK-05 rules-deck 5 write error
      // @title Deny Deck physical deletion by the non-anonymous owner
      it("[FIRESTORE-RULES-DECK-05] rejects owner physical deletion", async () => {
        // Given: The requester is the non-anonymous owner. An existing Deck belongs to uid.
        const id = uuid();
        await createData("deck", id, { uid: "uid" });
        // When: Physically delete the Deck document through the Rules-enabled SDK.
        // Then: Rules reject this Deck physically delete request.
        await assertFails(deleteDoc(doc(db, "deck", id)));
      });

      // @case FIRESTORE-RULES-DECK-25 rules-deck 25 write normal
      // @title Allow owner tombstoning and edits that preserve Deck deletion
      it("[FIRESTORE-RULES-DECK-25] allows tombstoning and edits that preserve deletion", async () => {
        // Given: The non-anonymous owner has an active Deck.
        const reference = doc(db, "deck", uuid());
        await createData("deck", reference.id, { uid: "uid" });
        // When: Set the Deck deletion time to 1000.
        // Then: Rules accept the owner tombstone.
        await assertSucceeds(updateDoc(reference, { deletedAt: 1000 }));
        // When: Edit the logically deleted Deck name to Updated without clearing deletedAt.
        // Then: Rules accept the edit. The saved Deck retains deletedAt 1000 and the Updated content.
        await assertSucceeds(updateDoc(reference, { name: "Updated" }));
        expect((await getDoc(reference)).data()).toMatchObject({ deletedAt: 1000, name: "Updated" });
      });

      // @case FIRESTORE-RULES-DECK-26 rules-deck 26 write error
      // @title Deny clearing or omitting an existing Deck tombstone
      it.each(["clear", "remove", "replace"])(
        "[FIRESTORE-RULES-DECK-26] rejects restoring a tombstoned Deck through %s",
        async (operation) => {
          // Given: The non-anonymous owner has a saved Deck with deletedAt 1000. Rows attempt null, field removal, or replacement without deletedAt.
          const reference = doc(db, "deck", uuid());
          const data = { uid: "uid", name: "Deleted" };
          await createData("deck", reference.id, { ...data, deletedAt: 1000 });
          const before = (await getDoc(reference)).data();
          // When: Attempt the row's deletion-field reset, removal, or full document replacement.
          // Then: Rules reject restoration and every saved Deck value remains unchanged.
          await assertFails(
            operation === "replace"
              ? setDoc(reference, data)
              : updateDoc(reference, { deletedAt: operation === "clear" ? null : deleteField() })
          );
          expect((await getDoc(reference)).data()).toEqual(before);
        }
      );

      // @case FIRESTORE-RULES-DECK-28 rules-deck 28 write both
      // @title Deny Deck creation as public and accept queued creates with isPublic false
      it("[FIRESTORE-RULES-DECK-28] rejects creating a public deck but accepts isPublic: false", async () => {
        // Given: The requester is the non-anonymous owner uid.
        // When: Create an owned Deck that includes isPublic: true.
        // Then: Rules reject the create.
        await assertFails(setDoc(doc(db, "deck", uuid()), { ...deckFields, uid: "uid", isPublic: true }));
        // When: Create an owned Deck that includes isPublic: false, as the app queues it before sign-in.
        // Then: Rules allow the create so that the queued Deck is not lost.
        await assertSucceeds(setDoc(doc(db, "deck", uuid()), { ...deckFields, uid: "uid", isPublic: false }));
      });

      // @case FIRESTORE-RULES-DECK-29 rules-deck 29 write both
      // @title Allow only updates that keep or remove legacy isPublic
      it.each([
        [{}, { isPublic: false }, false],
        [{}, { isPublic: null }, false],
        [{ isPublic: false }, { isPublic: true }, false],
        [{ isPublic: true }, { isPublic: false }, false],
        [{ isPublic: true }, { name: "Updated" }, true],
        [{ isPublic: true }, { isPublic: deleteField() }, true],
      ])(
        "[FIRESTORE-RULES-DECK-29] keeps legacy isPublic unchanged (stored=%j, update=%j)",
        async (stored, update, allowed) => {
          // Given: The owner has an active Deck stored without isPublic, with isPublic: false, or with isPublic: true.
          const reference = doc(db, "deck", uuid());
          await createData("deck", reference.id, { uid: "uid", ...stored });
          // When: Add isPublic, change its value, rename the Deck, or delete isPublic.
          const write = updateDoc(reference, update);
          // Then: Rules reject adding or changing isPublic and allow the rename and the deletion.
          await (allowed ? assertSucceeds(write) : assertFails(write));
        }
      );

      // @case FIRESTORE-RULES-DECK-30 rules-deck 30 write both
      // @title Validate Deck keys, field types, and the embedded id
      it("[FIRESTORE-RULES-DECK-30] accepts app-shaped Decks and rejects unknown keys, wrong types, and foreign ids", async () => {
        // Given: The non-anonymous owner uid prepares a Deck as the app writes it, with its document id and both filters.
        const filter = { selectedTags: ["a"], tagAndFilter: true };
        const deck = { ...deckFields, uid: "uid", studyFilter: filter, cardFilter: filter };
        const { name: _, ...unnamed } = deck;
        const reference = doc(db, "deck", uuid());
        // When: Create the Deck with its document id as embedded id, then again with a later createdAt, as a retry does.
        // Then: Rules accept the create and the retry, which replaces the saved Deck.
        await assertSucceeds(setDoc(reference, { ...deck, id: reference.id }));
        await assertSucceeds(setDoc(reference, { ...deck, id: reference.id, createdAt: 2000 }));
        // When: Create or update Decks with an unknown key, a wrong-typed field, a missing name, another id, or a malformed filter.
        // Then: Rules reject every write.
        for (const invalid of [
          { ...deck, url: "https://example.com" },
          { ...deck, name: 1 },
          { ...deck, category: null },
          { ...deck, convertToBr: "false" },
          { ...deck, createdAt: "0" },
          { ...deck, deletedAt: "0" },
          unnamed,
          { ...deck, id: "other" },
          { ...deck, studyFilter: { ...filter, extra: true } },
          { ...deck, cardFilter: { ...filter, selectedTags: "a" } },
        ])
          await assertFails(setDoc(doc(db, "deck", uuid()), invalid));
        for (const update of [
          { url: "https://example.com" },
          { name: 1 },
          { id: "other" },
          { studyFilter: { selectedTags: ["a"] } },
        ])
          await assertFails(updateDoc(reference, update));
        // Given: The owner also has a saved Deck that still carries a retired url field.
        const legacy = doc(db, "deck", uuid());
        await createData("deck", legacy.id, { uid: "uid", url: "https://example.com" });
        // When: Rename the legacy Deck, then tombstone it.
        // Then: Rules accept both writes because they leave the retired field unchanged.
        await assertSucceeds(updateDoc(legacy, { name: "Renamed" }));
        await assertSucceeds(updateDoc(legacy, { deletedAt: 1000 }));
      });

      // @case FIRESTORE-RULES-DECK-20 rules-deck 20 write error
      // @title Deny owner UID changes, null, removal, and omission
      it("[FIRESTORE-RULES-DECK-20] rejects changing or removing the owner UID", async () => {
        // Given: The non-anonymous requester uid owns the saved Deck.
        const id = uuid();
        await createData("deck", id, { uid: "uid" });
        const reference = doc(db, "deck", id);
        // When: Change uid to another-user.
        // Then: Rules reject ownership transfer.
        await assertFails(updateDoc(reference, { uid: "another-user" }));
        // When: Set uid to null.
        // Then: Rules reject a null owner UID.
        await assertFails(updateDoc(reference, { uid: null }));
        // When: Remove the uid field.
        // Then: Rules reject removing the owner UID.
        await assertFails(updateDoc(reference, { uid: deleteField() }));
        // When: Replace the document without uid.
        // Then: Rules reject replacement that omits ownership.
        await assertFails(setDoc(reference, { ...deckFields, name: "replacement" }));
      });

      // @case FIRESTORE-RULES-DECK-22 rules-deck 22 read normal
      // @title List active and deleted owned Decks without foreign Decks
      it("[FIRESTORE-RULES-DECK-22] lists only the owner's decks including deleted decks", async () => {
        // Given: The requester owns active private and public Decks and a deleted public Deck. Another user owns separate active private and public Decks.
        await createData("deck", "private", { uid: "uid", isPublic: false, deletedAt: null });
        await createData("deck", "public", { uid: "uid", isPublic: true, deletedAt: null });
        await createData("deck", "deleted", { uid: "uid", isPublic: true, deletedAt: 1000 });
        await createData("deck", "other-public", { uid: "another-user", isPublic: true, deletedAt: null });
        await createData("deck", "other-private", { uid: "another-user", isPublic: false, deletedAt: null });
        // When: Query Decks with uid equal to the authenticated requester.
        const snapshot = await assertSucceeds(
          getDocs(query(firestoreCollection(db, "deck"), where("uid", "==", "uid")))
        );
        // Then: The exact result IDs are deleted, private, and public, excluding both other-owner Decks.
        expect(snapshot.docs.map((document) => document.id).sort()).toEqual(["deleted", "private", "public"]);
      });
    });

    describe("card", () => {
      // @case FIRESTORE-RULES-CARD-02 rules-card 2 read normal
      // @title Allow Card reads by the non-anonymous owner
      it("[FIRESTORE-RULES-CARD-02] should read a card", async () => {
        // Given: The requester is the non-anonymous owner. An existing Card belongs to uid.
        const id = uuid();
        await createData("card", id, { uid: "uid" });
        // When: Read the Card document through the Rules-enabled SDK.
        // Then: Rules authorize this Card read request.
        await assertSucceeds(getDoc(doc(db, "card", id)));
      });

      // @case FIRESTORE-RULES-CARD-03 rules-card 3 write normal
      // @title Allow Card creation by the non-anonymous owner
      it("[FIRESTORE-RULES-CARD-03] should create a card", async () => {
        // Given: The requester is the non-anonymous owner. The proposed Card document claims owner uid and the parent Deck belongs to uid.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid" });
        // When: Create the Card document through the Rules-enabled SDK.
        // Then: Rules authorize this Card create request.
        await assertSucceeds(setDoc(doc(db, "card", id), { ...cardFields, uid: "uid", deckId }));
      });

      // @case FIRESTORE-RULES-CARD-28 rules-card 28 write error
      // @title Deny Card creation by the non-anonymous owner without an owned parent Deck
      it.each(["missing", "foreign-owned"])(
        "[FIRESTORE-RULES-CARD-28] rejects creating a card under a %s parent Deck",
        async (parent) => {
          // Given: The requester is the non-anonymous owner and the proposed Card claims owner uid. Rows use a parent Deck that does not exist or belongs to other.
          const [deckId, id] = [uuid(), uuid()];
          if (parent === "foreign-owned") await createData("deck", deckId, { uid: "other" });
          const card = { ...cardFields, uid: "uid", deckId };
          // When: Create the Card document through the Rules-enabled SDK.
          // Then: Rules reject this Card create request.
          await assertFails(setDoc(doc(db, "card", id), card));
          // Given: The parent Deck now belongs to uid.
          await createData("deck", deckId, { uid: "uid" });
          // When: Send the same create request again.
          // Then: Rules accept it, so only the parent Deck caused the rejection.
          await assertSucceeds(setDoc(doc(db, "card", id), card));
        }
      );

      // @case FIRESTORE-RULES-CARD-04 rules-card 4 write normal
      // @title Allow Card updates by the non-anonymous owner
      it("[FIRESTORE-RULES-CARD-04] should update a card", async () => {
        // Given: The requester is the non-anonymous owner. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid" });
        await createData("card", id, { uid: "uid", deckId });
        // When: Update the Card document with frontText set to Updated.
        // Then: Rules authorize this Card update request.
        await assertSucceeds(updateDoc(doc(db, "card", id), { frontText: "Updated" }));
      });

      // @case FIRESTORE-RULES-CARD-29 rules-card 29 write error
      // @title Deny Card updates by the non-anonymous owner when the parent Deck is missing
      it("[FIRESTORE-RULES-CARD-29] rejects updating a card whose parent Deck is missing", async () => {
        // Given: The requester is the non-anonymous owner. An existing Card belongs to uid, but its parent Deck does not exist. Its FSRS and deletedAt are null.
        const [deckId, id] = [uuid(), uuid()];
        await createData("card", id, { uid: "uid", deckId });
        // When: Update the Card document with frontText set to Updated.
        // Then: Rules reject this Card update request.
        await assertFails(updateDoc(doc(db, "card", id), { frontText: "Updated" }));
        // Given: The parent Deck now exists and belongs to uid.
        await createData("deck", deckId, { uid: "uid" });
        // When: Send the same update request again.
        // Then: Rules accept it, so only the missing parent Deck caused the rejection.
        await assertSucceeds(updateDoc(doc(db, "card", id), { frontText: "Updated" }));
      });

      // @case FIRESTORE-RULES-CARD-05 rules-card 5 write error
      // @title Deny Card physical deletion by the non-anonymous owner
      it("[FIRESTORE-RULES-CARD-05] rejects owner physical deletion", async () => {
        // Given: The requester is the non-anonymous owner. An existing Card belongs to uid.
        const id = uuid();
        await createData("card", id, { uid: "uid" });
        // When: Physically delete the Card document through the Rules-enabled SDK.
        // Then: Rules reject this Card physically delete request.
        await assertFails(deleteDoc(doc(db, "card", id)));
      });

      // @case FIRESTORE-RULES-CARD-25 rules-card 25 write normal
      // @title Allow owner tombstoning and edits that preserve Card deletion
      it("[FIRESTORE-RULES-CARD-25] allows tombstoning and edits that preserve deletion", async () => {
        // Given: The non-anonymous owner has an active Card in an owned parent Deck.
        const deckId = uuid();
        const reference = doc(db, "card", uuid());
        await createData("deck", deckId, { uid: "uid" });
        await createData("card", reference.id, { uid: "uid", deckId });
        // When: Set the Card deletion time to 1000.
        // Then: Rules accept the owner tombstone.
        await assertSucceeds(updateDoc(reference, { deletedAt: 1000 }));
        // When: Edit the logically deleted Card frontText to Updated without clearing deletedAt.
        // Then: Rules accept the edit. The saved Card retains deletedAt 1000 and the Updated content.
        await assertSucceeds(updateDoc(reference, { frontText: "Updated" }));
        expect((await getDoc(reference)).data()).toMatchObject({ deletedAt: 1000, frontText: "Updated" });
      });

      // @case FIRESTORE-RULES-CARD-26 rules-card 26 write error
      // @title Deny clearing or omitting an existing Card tombstone
      it.each(["clear", "remove", "replace"])(
        "[FIRESTORE-RULES-CARD-26] rejects restoring a tombstoned Card through %s",
        async (operation) => {
          // Given: The non-anonymous owner has a saved Card with deletedAt 1000. Rows attempt null, field removal, or replacement without deletedAt.
          const deckId = uuid();
          const reference = doc(db, "card", uuid());
          const data = { uid: "uid", deckId, fsrs: null, createdAt: 0, frontText: "Deleted" };
          await createData("deck", deckId, { uid: "uid" });
          await createData("card", reference.id, { ...data, deletedAt: 1000 });
          const before = (await getDoc(reference)).data();
          // When: Attempt the row's deletion-field reset, removal, or full document replacement.
          // Then: Rules reject restoration and every saved Card value remains unchanged.
          await assertFails(
            operation === "replace"
              ? setDoc(reference, data)
              : updateDoc(reference, { deletedAt: operation === "clear" ? null : deleteField() })
          );
          expect((await getDoc(reference)).data()).toEqual(before);
        }
      );

      // @case FIRESTORE-RULES-CARD-30 rules-card 30 write both
      // @title Validate Card field types and the embedded id
      it("[FIRESTORE-RULES-CARD-30] accepts app-shaped Cards and rejects wrong types and foreign ids", async () => {
        // Given: The non-anonymous owner uid has a Deck and prepares a Card as the app writes it, with its document id.
        const deckId = uuid();
        await createData("deck", deckId, { uid: "uid" });
        const card = { ...cardFields, uid: "uid", deckId, tags: ["a"] };
        const { backText: _, ...withoutBack } = card;
        const reference = doc(db, "card", uuid());
        // When: Create the Card with an embedded id equal to its document id.
        // Then: Rules accept the create.
        await assertSucceeds(setDoc(reference, { ...card, id: reference.id }));
        // When: Create or update Cards with a wrong-typed field, a missing backText, or another id.
        // Then: Rules reject every write.
        for (const invalid of [
          { ...card, frontText: 1 },
          withoutBack,
          { ...card, tags: "a" },
          { ...card, uniqueKey: null },
          { ...card, createdAt: "0" },
          { ...card, deletedAt: "0" },
          { ...card, id: "other" },
        ])
          await assertFails(setDoc(doc(db, "card", uuid()), invalid));
        for (const update of [{ frontText: 1 }, { tags: "a" }, { id: "other" }])
          await assertFails(updateDoc(reference, update));
      });
    });
  });

  describe("invalid authenticated context", () => {
    let db: firebase.default.firestore.Firestore;

    beforeEach(() => {
      // Given: Authenticate the Rules-enabled client as non-owner invalid through google.com.
      db = testEnv
        .authenticatedContext("invalid", { firebase: { sign_in_provider: "google.com", identities: {} } })
        .firestore();
    });

    describe("deck", () => {
      // @case FIRESTORE-RULES-DECK-06 rules-deck 6 read error
      // @title Deny Deck reads by a different authenticated user
      it.each([{}, { isPublic: false }])(
        "[FIRESTORE-RULES-DECK-06] should not read a deck (visibility=%j)",
        async (visibility) => {
          // Given: The requester is a different authenticated user. An existing Deck belongs to uid. Independent rows omit isPublic or set it false.
          const id = uuid();
          await createData("deck", id, { uid: "uid", ...visibility });
          // When: Read the Deck document through the Rules-enabled SDK.
          // Then: Rules reject this Deck read request in every visibility row.
          await assertFails(getDoc(doc(db, "deck", id)));
        }
      );

      // @case FIRESTORE-RULES-DECK-07 rules-deck 7 read error
      // @title Deny a different authenticated user reads of a Deck with legacy isPublic
      it("[FIRESTORE-RULES-DECK-07] should not read a legacy public deck", async () => {
        // Given: The requester is a different authenticated user. An existing Deck belongs to uid and keeps legacy isPublic: true.
        const id = uuid();
        await createData("deck", id, { uid: "uid", isPublic: true });
        // When: Read the Deck document through the Rules-enabled SDK.
        // Then: Rules deny this Deck read request.
        await assertFails(getDoc(doc(db, "deck", id)));
      });

      // @case FIRESTORE-RULES-DECK-08 rules-deck 8 write error
      // @title Deny Deck creation by a different authenticated user
      it("[FIRESTORE-RULES-DECK-08] should not create a deck", async () => {
        // Given: The requester is a different authenticated user. The proposed Deck document claims owner uid.
        const id = uuid();
        // When: Create the Deck document through the Rules-enabled SDK.
        // Then: Rules reject this Deck create request.
        await assertFails(setDoc(doc(db, "deck", id), { ...deckFields, uid: "uid" }));
      });

      // @case FIRESTORE-RULES-DECK-09 rules-deck 9 write error
      // @title Deny Deck updates by a different authenticated user
      it.each([{}, { isPublic: false }, { isPublic: true }])(
        "[FIRESTORE-RULES-DECK-09] should not update a deck (visibility=%j)",
        async (visibility) => {
          // Given: The requester is a different authenticated user. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.
          const id = uuid();
          await createData("deck", id, { uid: "uid", deletedAt: null, ...visibility });
          // When: Update the Deck document with the supplied name change.
          // Then: Rules reject this Deck update request in every visibility row.
          await assertFails(updateDoc(doc(db, "deck", id), { uid: "uid", name: "update" }));
        }
      );

      // @case FIRESTORE-RULES-DECK-10 rules-deck 10 write error
      // @title Deny Deck physical deletion by a different authenticated user
      it.each([{}, { isPublic: false }, { isPublic: true }])(
        "[FIRESTORE-RULES-DECK-10] should not delete a deck (visibility=%j)",
        async (visibility) => {
          // Given: The requester is a different authenticated user. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.
          const id = uuid();
          await createData("deck", id, { uid: "uid", deletedAt: null, ...visibility });
          // When: Physically delete the Deck document through the Rules-enabled SDK.
          // Then: Rules reject this Deck physically delete request in every visibility row.
          await assertFails(deleteDoc(doc(db, "deck", id)));
        }
      );
    });

    // @case FIRESTORE-RULES-DECK-21 rules-deck 21 write error
    // @title Deny taking another account's Deck through update or replacement
    it.each([false, true])(
      "[FIRESTORE-RULES-DECK-21] rejects taking ownership of another user's deck (isPublic=%s)",
      async (isPublic) => {
        // Given: The authenticated requester invalid accesses a Deck owned by uid. Rows cover private and public visibility.
        const id = uuid();
        await createData("deck", id, { uid: "uid", isPublic, deletedAt: null });
        const reference = doc(db, "deck", id);
        // When: Update the foreign Deck to claim requester UID invalid.
        // Then: Rules reject the ownership takeover through update.
        await assertFails(updateDoc(reference, { uid: "invalid" }));
        // When: Replace the foreign Deck with a document claiming requester ownership.
        // Then: Rules reject the ownership takeover through replacement.
        await assertFails(setDoc(reference, { ...deckFields, uid: "invalid", name: "replacement" }));
      }
    );

    describe("card", () => {
      // @case FIRESTORE-RULES-CARD-06 rules-card 6 read error
      // @title Deny Card reads by a different authenticated user
      it("[FIRESTORE-RULES-CARD-06] should not read a card", async () => {
        // Given: The requester is a different authenticated user. An existing Card belongs to uid.
        const id = uuid();
        await createData("card", id, { uid: "uid" });
        // When: Read the Card document through the Rules-enabled SDK.
        // Then: Rules reject this Card read request.
        await assertFails(getDoc(doc(db, "card", id)));
      });

      // @case FIRESTORE-RULES-CARD-07 rules-card 7 read error
      // @title Deny a different authenticated user reads of a Card under a Deck with legacy isPublic
      it("[FIRESTORE-RULES-CARD-07] should not read a card in a legacy public deck", async () => {
        // Given: The requester is a different authenticated user. An existing Card belongs to uid and its parent Deck keeps legacy isPublic: true.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid", isPublic: true });
        await createData("card", id, { uid: "uid", deckId });
        // When: Read the Card document through the Rules-enabled SDK.
        // Then: Rules deny this Card read request.
        await assertFails(getDoc(doc(db, "card", id)));
      });

      // @case FIRESTORE-RULES-CARD-08 rules-card 8 write error
      // @title Deny Card creation by a different authenticated user
      it("[FIRESTORE-RULES-CARD-08] should not create a card", async () => {
        // Given: The requester is a different authenticated user. The proposed Card document claims owner uid and the parent Deck belongs to uid.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid" });
        const card = { ...cardFields, uid: "uid", deckId };
        // When: Create the Card document through the Rules-enabled SDK.
        // Then: Rules reject this Card create request.
        await assertFails(setDoc(doc(db, "card", id), card));
        // When: The non-anonymous owner sends the same create request.
        // Then: Rules accept it, so only the requester caused the rejection.
        await assertSucceeds(setDoc(doc(ownerDb(), "card", id), card));
      });

      // @case FIRESTORE-RULES-CARD-09 rules-card 9 write error
      // @title Deny Card updates by a different authenticated user
      it("[FIRESTORE-RULES-CARD-09] should not update a card", async () => {
        // Given: The requester is a different authenticated user. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid" });
        await createData("card", id, { uid: "uid", deckId });
        // When: Update the Card document with frontText set to Updated.
        // Then: Rules reject this Card update request.
        await assertFails(updateDoc(doc(db, "card", id), { frontText: "Updated" }));
        // When: The non-anonymous owner sends the same update request.
        // Then: Rules accept it, so only the requester caused the rejection.
        await assertSucceeds(updateDoc(doc(ownerDb(), "card", id), { frontText: "Updated" }));
      });

      // @case FIRESTORE-RULES-CARD-10 rules-card 10 write error
      // @title Deny Card physical deletion by a different authenticated user
      it("[FIRESTORE-RULES-CARD-10] should not delete a card", async () => {
        // Given: The requester is a different authenticated user. An existing Card belongs to uid.
        const id = uuid();
        await createData("card", id, { uid: "uid" });
        // When: Physically delete the Card document through the Rules-enabled SDK.
        // Then: Rules reject this Card physically delete request.
        await assertFails(deleteDoc(doc(db, "card", id)));
      });
    });
  });

  describe("anonymous context with a matching owner UID", () => {
    let db: firebase.default.firestore.Firestore;

    beforeEach(() => {
      // Given: Authenticate the Rules-enabled client anonymously with UID uid.
      db = testEnv
        .authenticatedContext("uid", { firebase: { sign_in_provider: "anonymous", identities: {} } })
        .firestore();
    });

    // @case FIRESTORE-RULES-DECK-11 rules-deck 11 write error
    // @title Deny Deck creation by an anonymous account with the owner UID
    it("[FIRESTORE-RULES-DECK-11] rejects creating a deck", async () => {
      // Given: The requester is an anonymous account with the owner UID. The proposed Deck document claims owner uid.
      const deckId = uuid();
      await createData("deck", deckId, { uid: "uid" });
      // When: Create the Deck document through the Rules-enabled SDK.
      // Then: Rules reject this Deck create request.
      await assertFails(setDoc(doc(db, "deck", uuid()), { ...deckFields, uid: "uid" }));
    });

    // @case FIRESTORE-RULES-CARD-11 rules-card 11 write error
    // @title Deny Card creation by an anonymous account with the owner UID
    it("[FIRESTORE-RULES-CARD-11] rejects creating a card", async () => {
      // Given: The requester is an anonymous account with the owner UID. The proposed Card document claims owner uid and the parent Deck belongs to uid.
      const [deckId, id] = [uuid(), uuid()];
      await createData("deck", deckId, { uid: "uid" });
      const card = { ...cardFields, uid: "uid", deckId };
      // When: Create the Card document through the Rules-enabled SDK.
      // Then: Rules reject this Card create request.
      await assertFails(setDoc(doc(db, "card", id), card));
      // When: The non-anonymous owner sends the same create request.
      // Then: Rules accept it, so only the anonymous sign-in caused the rejection.
      await assertSucceeds(setDoc(doc(ownerDb(), "card", id), card));
    });

    // @case FIRESTORE-RULES-DECK-12 rules-deck 12 write error
    // @title Deny Deck updates by an anonymous account with the owner UID
    it.each([{}, { isPublic: false }, { isPublic: true }])(
      "[FIRESTORE-RULES-DECK-12] rejects updating an existing deck (visibility=%j)",
      async (visibility) => {
        // Given: The requester is an anonymous account with the owner UID. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.
        const id = uuid();
        await createData("deck", id, { uid: "uid", deletedAt: null, ...visibility });
        // When: Update the Deck document with the supplied name change.
        // Then: Rules reject this Deck update request in every visibility row.
        await assertFails(updateDoc(doc(db, "deck", id), { name: "guest update" }));
      }
    );

    // @case FIRESTORE-RULES-CARD-12 rules-card 12 write error
    // @title Deny Card updates by an anonymous account with the owner UID
    it("[FIRESTORE-RULES-CARD-12] rejects updating an existing card", async () => {
      // Given: The requester is an anonymous account with the owner UID. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.
      const [deckId, id] = [uuid(), uuid()];
      await createData("deck", deckId, { uid: "uid" });
      await createData("card", id, { uid: "uid", deckId });
      // When: Update the Card document with frontText set to Updated.
      // Then: Rules reject this Card update request.
      await assertFails(updateDoc(doc(db, "card", id), { frontText: "Updated" }));
      // When: The non-anonymous owner sends the same update request.
      // Then: Rules accept it, so only the anonymous sign-in caused the rejection.
      await assertSucceeds(updateDoc(doc(ownerDb(), "card", id), { frontText: "Updated" }));
    });

    // @case FIRESTORE-RULES-DECK-13 rules-deck 13 write error
    // @title Deny Deck physical deletion by an anonymous account with the owner UID
    it.each([{}, { isPublic: false }, { isPublic: true }])(
      "[FIRESTORE-RULES-DECK-13] rejects deleting an existing deck (visibility=%j)",
      async (visibility) => {
        // Given: The requester is an anonymous account with the owner UID. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.
        const id = uuid();
        await createData("deck", id, { uid: "uid", deletedAt: null, ...visibility });
        // When: Physically delete the Deck document through the Rules-enabled SDK.
        // Then: Rules reject this Deck physically delete request in every visibility row.
        await assertFails(deleteDoc(doc(db, "deck", id)));
      }
    );

    // @case FIRESTORE-RULES-CARD-13 rules-card 13 write error
    // @title Deny Card physical deletion by an anonymous account with the owner UID
    it("[FIRESTORE-RULES-CARD-13] rejects deleting an existing card", async () => {
      // Given: The requester is an anonymous account with the owner UID. An existing Card belongs to uid.
      const id = uuid();
      await createData("card", id, { uid: "uid" });
      // When: Physically delete the Card document through the Rules-enabled SDK.
      // Then: Rules reject this Card physically delete request.
      await assertFails(deleteDoc(doc(db, "card", id)));
    });

    // @case FIRESTORE-RULES-DECK-14 rules-deck 14 read both
    // @title Allow an anonymous user to read only Decks with the same UID
    it("[FIRESTORE-RULES-DECK-14] reads its own deck but not another user's legacy public deck", async () => {
      // Given: The requester is an anonymous user uid. An active Deck belongs to uid, and another-user's Deck keeps legacy isPublic: true.
      const [ownId, otherId] = [uuid(), uuid()];
      await createData("deck", ownId, { uid: "uid", deletedAt: null });
      await createData("deck", otherId, { uid: "another-user", isPublic: true });
      // When: Read the Deck with the same UID.
      // Then: Rules authorize it because reads match the owner UID, not the sign-in provider.
      await assertSucceeds(getDoc(doc(db, "deck", ownId)));
      // When: Read another-user's Deck with legacy isPublic.
      // Then: Rules deny the read.
      await assertFails(getDoc(doc(db, "deck", otherId)));
    });

    // @case FIRESTORE-RULES-DECK-24 rules-deck 24 read error
    // @title Deny anonymous reads of another owner's private Deck
    it.each([{}, { isPublic: false }])(
      "[FIRESTORE-RULES-DECK-24] rejects reading another user's private deck (visibility=%j)",
      async (visibility) => {
        // Given: An anonymous account with uid accesses a Deck owned by another-user. Rows omit isPublic or set it false.
        const id = uuid();
        await createData("deck", id, { uid: "another-user", ...visibility });
        // When: Read the foreign private Deck.
        // Then: Rules deny the read for both visibility rows.
        await assertFails(getDoc(doc(db, "deck", id)));
      }
    );

    // @case FIRESTORE-RULES-CARD-14 rules-card 14 read both
    // @title Allow an anonymous user to read only Cards with the same UID
    it("[FIRESTORE-RULES-CARD-14] reads its own card but not a card in another user's legacy public deck", async () => {
      // Given: The requester is an anonymous user uid. A Card belongs to uid, and another-user's Card sits under a Deck that keeps legacy isPublic: true.
      const [ownDeckId, otherDeckId, ownCardId, otherCardId] = [uuid(), uuid(), uuid(), uuid()];
      await createData("deck", ownDeckId, { uid: "uid" });
      await createData("card", ownCardId, { uid: "uid", deckId: ownDeckId });
      await createData("deck", otherDeckId, { uid: "another-user", isPublic: true });
      await createData("card", otherCardId, { uid: "another-user", deckId: otherDeckId });
      // When: Read the Card with the same UID.
      // Then: Rules authorize it because reads match the owner UID, not the sign-in provider.
      await assertSucceeds(getDoc(doc(db, "card", ownCardId)));
      // When: Read another-user's Card under the Deck with legacy isPublic.
      // Then: Rules deny the read.
      await assertFails(getDoc(doc(db, "card", otherCardId)));
    });
  });

  describe("unauthenticated context", () => {
    let db: firebase.default.firestore.Firestore;

    beforeEach(() => {
      // Given: Use a Rules-enabled client without authentication credentials.
      db = testEnv.unauthenticatedContext().firestore();
    });

    describe("deck", () => {
      // @case FIRESTORE-RULES-DECK-15 rules-deck 15 read error
      // @title Deny Deck reads by an unauthenticated visitor
      it.each([{}, { isPublic: false }])(
        "[FIRESTORE-RULES-DECK-15] should not read a deck (visibility=%j)",
        async (visibility) => {
          // Given: The requester is an unauthenticated visitor. An existing Deck belongs to uid. Independent rows omit isPublic or set it false.
          const id = uuid();
          await createData("deck", id, { uid: "uid", ...visibility });
          // When: Read the Deck document through the Rules-enabled SDK.
          // Then: Rules reject this Deck read request in every visibility row.
          await assertFails(getDoc(doc(db, "deck", id)));
        }
      );

      // @case FIRESTORE-RULES-DECK-16 rules-deck 16 read error
      // @title Deny unauthenticated reads of a Deck with legacy isPublic
      it("[FIRESTORE-RULES-DECK-16] should not read a legacy public deck", async () => {
        // Given: The requester is an unauthenticated visitor. An existing Deck belongs to uid and keeps legacy isPublic: true.
        const id = uuid();
        await createData("deck", id, { uid: "uid", isPublic: true });
        // When: Read the Deck document through the Rules-enabled SDK.
        // Then: Rules deny this Deck read request.
        await assertFails(getDoc(doc(db, "deck", id)));
      });

      // @case FIRESTORE-RULES-DECK-17 rules-deck 17 write error
      // @title Deny Deck creation by an unauthenticated visitor
      it("[FIRESTORE-RULES-DECK-17] should not create a deck", async () => {
        // Given: The requester is an unauthenticated visitor. The proposed Deck document claims owner uid.
        const id = uuid();
        // When: Create the Deck document through the Rules-enabled SDK.
        // Then: Rules reject this Deck create request.
        await assertFails(setDoc(doc(db, "deck", id), { ...deckFields, uid: "uid" }));
      });

      // @case FIRESTORE-RULES-DECK-18 rules-deck 18 write error
      // @title Deny Deck updates by an unauthenticated visitor
      it.each([{}, { isPublic: false }, { isPublic: true }])(
        "[FIRESTORE-RULES-DECK-18] should not update a deck (visibility=%j)",
        async (visibility) => {
          // Given: The requester is an unauthenticated visitor. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.
          const id = uuid();
          await createData("deck", id, { uid: "uid", deletedAt: null, ...visibility });
          // When: Update the Deck document with the supplied name change.
          // Then: Rules reject this Deck update request in every visibility row.
          await assertFails(updateDoc(doc(db, "deck", id), { uid: "uid", name: "update" }));
        }
      );

      // @case FIRESTORE-RULES-DECK-19 rules-deck 19 write error
      // @title Deny Deck physical deletion by an unauthenticated visitor
      it.each([{}, { isPublic: false }, { isPublic: true }])(
        "[FIRESTORE-RULES-DECK-19] should not delete a deck (visibility=%j)",
        async (visibility) => {
          // Given: The requester is an unauthenticated visitor. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.
          const id = uuid();
          await createData("deck", id, { uid: "uid", deletedAt: null, ...visibility });
          // When: Physically delete the Deck document through the Rules-enabled SDK.
          // Then: Rules reject this Deck physically delete request in every visibility row.
          await assertFails(deleteDoc(doc(db, "deck", id)));
        }
      );
    });

    describe("card", () => {
      // @case FIRESTORE-RULES-CARD-15 rules-card 15 read error
      // @title Deny Card reads by an unauthenticated visitor
      it("[FIRESTORE-RULES-CARD-15] should not read a card", async () => {
        // Given: The requester is an unauthenticated visitor. An existing Card belongs to uid.
        const id = uuid();
        await createData("card", id, { uid: "uid" });
        // When: Read the Card document through the Rules-enabled SDK.
        // Then: Rules reject this Card read request.
        await assertFails(getDoc(doc(db, "card", id)));
      });

      // @case FIRESTORE-RULES-CARD-16 rules-card 16 read error
      // @title Deny unauthenticated reads of a Card under a Deck with legacy isPublic
      it("[FIRESTORE-RULES-CARD-16] should not read a card in a legacy public deck", async () => {
        // Given: The requester is an unauthenticated visitor. An existing Card belongs to uid and its parent Deck keeps legacy isPublic: true.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid", isPublic: true });
        await createData("card", id, { uid: "uid", deckId });
        // When: Read the Card document through the Rules-enabled SDK.
        // Then: Rules deny this Card read request.
        await assertFails(getDoc(doc(db, "card", id)));
      });

      // @case FIRESTORE-RULES-CARD-17 rules-card 17 write error
      // @title Deny Card creation by an unauthenticated visitor
      it("[FIRESTORE-RULES-CARD-17] should not create a card", async () => {
        // Given: The requester is an unauthenticated visitor. The proposed Card document claims owner uid and the parent Deck belongs to uid.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid" });
        const card = { ...cardFields, uid: "uid", deckId };
        // When: Create the Card document through the Rules-enabled SDK.
        // Then: Rules reject this Card create request.
        await assertFails(setDoc(doc(db, "card", id), card));
        // When: The non-anonymous owner sends the same create request.
        // Then: Rules accept it, so only the requester caused the rejection.
        await assertSucceeds(setDoc(doc(ownerDb(), "card", id), card));
      });

      // @case FIRESTORE-RULES-CARD-18 rules-card 18 write error
      // @title Deny Card updates by an unauthenticated visitor
      it("[FIRESTORE-RULES-CARD-18] should not update a card", async () => {
        // Given: The requester is an unauthenticated visitor. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.
        const [deckId, id] = [uuid(), uuid()];
        await createData("deck", deckId, { uid: "uid" });
        await createData("card", id, { uid: "uid", deckId });
        // When: Update the Card document with frontText set to Updated.
        // Then: Rules reject this Card update request.
        await assertFails(updateDoc(doc(db, "card", id), { frontText: "Updated" }));
        // When: The non-anonymous owner sends the same update request.
        // Then: Rules accept it, so only the requester caused the rejection.
        await assertSucceeds(updateDoc(doc(ownerDb(), "card", id), { frontText: "Updated" }));
      });

      // @case FIRESTORE-RULES-CARD-19 rules-card 19 write error
      // @title Deny Card physical deletion by an unauthenticated visitor
      it("[FIRESTORE-RULES-CARD-19] should not delete a card", async () => {
        // Given: The requester is an unauthenticated visitor. An existing Card belongs to uid.
        const id = uuid();
        await createData("card", id, { uid: "uid" });
        // When: Physically delete the Card document through the Rules-enabled SDK.
        // Then: Rules reject this Card physically delete request.
        await assertFails(deleteDoc(doc(db, "card", id)));
      });
    });
  });

  // @case FIRESTORE-RULES-DECK-23 rules-deck 23 read error
  // @title Deny unrestricted and foreign-owner Deck queries
  it.each(["other-user", "anonymous", "unauthenticated"])(
    "[FIRESTORE-RULES-DECK-23] rejects unsafe deck queries from %s",
    async (actor) => {
      // Given: Owner uid has active private and public Decks. Rows use another account, an anonymous account, or no authentication.
      await createData("deck", "private", { uid: "uid", isPublic: false, deletedAt: null });
      await createData("deck", "public", { uid: "uid", isPublic: true, deletedAt: null });
      const db =
        actor === "unauthenticated"
          ? testEnv.unauthenticatedContext().firestore()
          : testEnv
              .authenticatedContext(actor, {
                firebase: { sign_in_provider: actor === "anonymous" ? "anonymous" : "google.com", identities: {} },
              })
              .firestore();
      // When: Query the Deck collection without ownership or public constraints.
      // Then: Rules reject the unrestricted collection query.
      await assertFails(getDocs(firestoreCollection(db, "deck")));
      // When: Query Decks restricted to the different owner uid.
      // Then: Rules reject the foreign-owner query because its scope can include private Decks.
      await assertFails(getDocs(query(firestoreCollection(db, "deck"), where("uid", "==", "uid"))));
    }
  );

  describe("Card FSRS", () => {
    const card = { ...cardFields, uid: "owner", deckId: "deck", createdAt: 1000 };
    const ownerDb = () =>
      testEnv
        .authenticatedContext("owner", { firebase: { sign_in_provider: "google.com", identities: {} } })
        .firestore();
    beforeEach(async () => {
      // Given: Seed the owner's public Deck and active Card with null FSRS.
      await createData("deck", "deck", { uid: "owner", isPublic: true });
      await createData("card", "card", card);
    });
    // @case FIRESTORE-RULES-CARD-20 rules-card 20 write error
    // @title Reject obsolete personal study fields on creation and update
    it.each(["difficulty", "numberOfSeen", "firstSeenAt", "lastSeenAt", "nextSeeingAt", "interval", "studySchedule"])(
      "[FIRESTORE-RULES-CARD-20] rejects legacy Card field %s",
      async (field) => {
        // Given: The owner has an active Card and parent Deck. Rows supply difficulty, numberOfSeen, firstSeenAt, lastSeenAt, nextSeeingAt, interval, or studySchedule.
        const db = ownerDb();
        // When: Create a new Card containing the row's obsolete field.
        // Then: Rules reject the unsupported field on creation.
        await assertFails(setDoc(doc(db, "card", "new"), { ...card, [field]: 1 }));
        // When: Add the same obsolete field to the saved Card.
        // Then: Rules reject the unsupported field on update.
        await assertFails(updateDoc(doc(db, "card", "card"), { [field]: 1 }));
      }
    );
    // @case FIRESTORE-RULES-CARD-21 rules-card 21 write both
    // @title Allow owner FSRS writes while protecting Card identity
    it("[FIRESTORE-RULES-CARD-21] permits owner FSRS updates and preserves Card identity", async () => {
      // Given: The non-anonymous owner has an active Card with null FSRS in an owned public Deck.
      const db = ownerDb();
      const reference = doc(db, "card", "card");
      // When: Read the Card by ID.
      // Then: Rules allow the owner document read.
      await assertSucceeds(getDoc(reference));
      // When: Query Cards restricted to owner UID.
      // Then: Rules allow the owner-scoped query.
      await assertSucceeds(getDocs(query(firestoreCollection(db, "card"), where("uid", "==", "owner"))));
      // When: Update the Card with the valid FSRS map.
      // Then: Rules accept the owner FSRS update.
      await assertSucceeds(updateDoc(reference, { fsrs: validFsrs, updatedAt: serverTimestamp() }));
      // When: Change the Card owner UID.
      // Then: Rules reject owner UID changes.
      await assertFails(updateDoc(reference, { uid: "other" }));
      // When: Change its parent Deck ID.
      // Then: Rules reject parent Deck changes.
      await assertFails(updateDoc(reference, { deckId: "other" }));
      // When: Change its original createdAt timestamp.
      // Then: Rules reject creation-time changes.
      await assertFails(updateDoc(reference, { createdAt: 2000 }));
      // When: Physically delete the Card.
      // Then: Rules reject physical deletion.
      await assertFails(deleteDoc(reference));
    });
    // @case FIRESTORE-RULES-CARD-22 rules-card 22 write both
    // @title Limit FSRS reads to the owner UID under a Deck with legacy isPublic and deny foreign and guest Card writes
    it.each([
      ["other", "permission-denied"],
      // The anonymous row shares the owner UID; Rules authorize reads by UID, not by sign-in provider.
      ["anonymous", validFsrs],
      ["unauthenticated", "permission-denied"],
    ])(
      "[FIRESTORE-RULES-CARD-22] limits legacy public Card FSRS reads to the owner UID and denies writes from %s",
      async (actor, expectedRead) => {
        // Given: An owned Deck with legacy isPublic contains an active Card with valid FSRS. Rows use another account, an anonymous account with owner UID, or no authentication.
        await createData("card", "card", { ...card, fsrs: validFsrs });
        const db =
          actor === "unauthenticated"
            ? testEnv.unauthenticatedContext().firestore()
            : testEnv
                .authenticatedContext(actor === "anonymous" ? "owner" : actor, {
                  firebase: { sign_in_provider: actor === "anonymous" ? "anonymous" : "google.com", identities: {} },
                })
                .firestore();
        const reference = doc(db, "card", "card");
        // When: Read the Card and keep either its FSRS or the rejection code.
        const read = await getDoc(reference).then(
          (snapshot) => snapshot.data()?.fsrs,
          (error: { code?: string }) => error.code
        );
        // Then: Only the owner UID reads the saved FSRS.
        expect(read).toEqual(expectedRead);
        // When: Overwrite the Card with the base document.
        // Then: Rules reject replacement by this requester.
        await assertFails(setDoc(reference, card));
        // When: Reset its FSRS to null.
        // Then: Rules reject the requester's FSRS update.
        await assertFails(updateDoc(reference, { fsrs: null, updatedAt: serverTimestamp() }));
        // When: Physically delete the public Card.
        // Then: Rules reject the requester's physical deletion.
        await assertFails(deleteDoc(reference));
      }
    );
    // @case FIRESTORE-RULES-CARD-23 rules-card 23 write both
    // @title Validate FSRS map shape and ownership without numeric validation
    it("[FIRESTORE-RULES-CARD-23] rejects invalid FSRS shape and foreign or deleted Cards", async () => {
      // Given: The non-anonymous owner has an active Card with null FSRS in their public Deck.
      const reference = doc(ownerDb(), "card", "card");
      // When: Set FSRS to scalar number 1.
      // Then: Rules reject scalar FSRS because only null or a map is allowed.
      await assertFails(updateDoc(reference, { fsrs: 1 }));
      // Detailed numeric validation belongs to the application parser.
      // When: Set FSRS to an empty map.
      // Then: Rules accept the empty map without requiring application FSRS fields.
      await assertSucceeds(updateDoc(reference, { fsrs: {} }));
      // When: Set FSRS to a map with difficulty 0 and infinite stability.
      // Then: Rules accept the map values. Detailed numeric validation belongs to application parsing.
      await assertSucceeds(updateDoc(reference, { fsrs: { ...validFsrs, difficulty: 0, stability: Infinity } }));
      // Given: Replace the stored Card with another owner's Card.
      await createData("card", "card", { ...card, uid: "other" });
      // When: Update the other owner's Card with valid FSRS.
      // Then: Rules reject updating another owner's Card.
      await assertFails(updateDoc(reference, { fsrs: validFsrs }));
      // Given: Restore Card ownership but set deletedAt to 1000.
      await createData("card", "card", { ...card, deletedAt: 1000 });
      // When: Update the logically deleted owned Card with valid FSRS.
      // Then: Rules reject changing FSRS on the deleted Card.
      await assertFails(updateDoc(reference, { fsrs: validFsrs }));
      // Given: Restore the active Card but change its parent Deck's owner.
      await createData("card", "card", card);
      await createData("deck", "deck", { uid: "other" });
      // When: Update the Card with valid FSRS under another owner's Deck.
      // Then: Rules reject the write under another owner's parent Deck.
      await assertFails(updateDoc(reference, { fsrs: validFsrs }));
    });
    // @case FIRESTORE-RULES-CARD-24 rules-card 24 write error
    // @title Prevent FSRS updates from recreating a physically deleted Card
    it("[FIRESTORE-RULES-CARD-24] cannot recreate a deleted Card through a rating update", async () => {
      // Given: The owner's Card is physically removed using Rules-disabled setup. Its parent Deck remains.
      const reference = doc(ownerDb(), "card", "card");
      await testEnv.withSecurityRulesDisabled(async (context) => {
        await deleteDoc(doc(context.firestore(), "card", "card"));
      });
      // When: Update FSRS using the removed Card's document reference.
      // Then: The update fails and does not recreate the missing Card.
      await assertFails(updateDoc(reference, { fsrs: validFsrs, updatedAt: serverTimestamp() }));
    });
  });
});
