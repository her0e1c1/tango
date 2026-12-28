import fs from "node:fs";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteApp, initializeApp } from "firebase/app";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
} from "firebase/firestore";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearRemoteCards, getCards, subscribeCards } from "@/entities/card";
import { clearRemoteDecks, getDecks, subscribeDecks } from "@/entities/deck";
import { replaceRemoteCards, replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { createCard, createDeck } from "@/test/factories";

type Kind = "card" | "deck";
const connection = vi.hoisted(() => ({ db: undefined as unknown as Firestore, uid: "" }));
vi.mock("@/shared/firebase", () => ({
  get db() {
    return connection.db;
  },
  auth: {
    get currentUser() {
      return { uid: connection.uid, isAnonymous: false };
    },
  },
}));
const token = { firebase: { sign_in_provider: "google.com", identities: {} } } as const;
const kinds = ["card", "deck"] as const;

describe("Firestore snapshot contracts", () => {
  let environment: RulesTestEnvironment;
  let remoteApp: ReturnType<typeof initializeApp>;
  let remote: Firestore;
  let uid: string;
  let stops: (() => void)[];
  const errors: Error[] = [];
  const data = (kind: Kind, id: string, display = id, owner = uid): DocumentData =>
    kind === "card"
      ? {
          ...createCard({ id, uid: owner, deckId: owner === uid ? "parent" : "other-parent", frontText: display }),
          updatedAt: serverTimestamp(),
        }
      : { ...createDeck({ id, uid: owner, name: display }), deletedAt: null, updatedAt: serverTimestamp() };
  const view = (kind: Kind) =>
    kind === "card"
      ? getCards().map(({ id, frontText }) => ({ id, display: frontText }))
      : getDecks().map(({ id, name }) => ({ id, display: name }));
  const seed = (kind: Kind, id: string, value = data(kind, id)) =>
    environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), kind, id), value);
    });
  async function prepare(kind: Kind) {
    if (kind === "card") await seed("deck", "parent", { ...data("deck", "parent"), isPublic: false });
  }
  function start(kind: Kind, owner = uid) {
    const ready = vi.fn();
    const error = vi.fn((failure: Error) => errors.push(failure));
    const stop = (kind === "card" ? subscribeCards : subscribeDecks)(owner, error, ready);
    stops.push(stop);
    return { ready, error, stop };
  }
  async function received(kind: Kind, expected: { id: string; display: string }[]) {
    await vi.waitFor(() => expect(view(kind)).toEqual(expected), { timeout: 10000 });
  }
  async function ready(observer: ReturnType<typeof start>) {
    await vi.waitFor(() => expect(observer.ready).toHaveBeenCalled(), { timeout: 10000 });
  }
  // The receiving SDK must observe the remote value before stopped callbacks are inspected.
  function arrival(kind: Kind, id: string, display: string) {
    return new Promise<void>((resolve, reject) => {
      const stop = onSnapshot(
        query(collection(connection.db, kind), where("uid", "==", uid)),
        { includeMetadataChanges: true },
        (snapshot) => {
          const document = snapshot.docs.find((item) => item.id === id);
          if (
            !snapshot.metadata.fromCache &&
            !snapshot.metadata.hasPendingWrites &&
            document?.data()[kind === "card" ? "frontText" : "name"] === display
          ) {
            stop();
            resolve();
          }
        },
        reject
      );
      stops.push(stop);
    });
  }
  beforeAll(async () => {
    // Given: Every case uses the repository's real authorization rules on its isolated emulator project.
    environment = await initializeTestEnvironment({
      projectId: "test-snapshot",
      firestore: {
        rules: fs.readFileSync("firestore.rules", "utf8"),
        host: import.meta.env.VITE_DB_HOST,
        port: Number(import.meta.env.VITE_DB_PORT),
      },
    });
  });
  beforeEach(async () => {
    // Given: Start each case with independent clients, a new owner, clean stores, and a valid parent Deck.
    await environment.clearFirestore();
    clearRemoteCards();
    clearRemoteDecks();
    errors.length = 0;
    stops = [];
    uid = crypto.randomUUID();
    connection.uid = uid;
    connection.db = environment.authenticatedContext(uid, token).firestore() as unknown as Firestore;
    remoteApp = initializeApp({ projectId: "test-snapshot" }, crypto.randomUUID());
    remote = getFirestore(remoteApp);
    connectFirestoreEmulator(remote, import.meta.env.VITE_DB_HOST, Number(import.meta.env.VITE_DB_PORT), {
      mockUserToken: { sub: uid, ...token },
    });
    replaceRemoteDecks([createDeck({ id: "parent", uid })]);
  });
  afterEach(async () => {
    for (const stop of stops) stop();
    await deleteApp(remoteApp);
  });
  afterAll(async () => environment.cleanup());

  // @case FIRESTORE-SNAPSHOT-01 snapshot 1 read normal
  // @title replaces stale state with an empty initial result
  // @anchor empty-initial-snapshot
  it.each(kinds)("FIRESTORE-SNAPSHOT-01 replaces stale %s state with an empty initial result", async (kind) => {
    // Given: No owned target documents exist, while stale received content remains in memory.
    await prepare(kind);
    if (kind === "deck") {
      await environment.withSecurityRulesDisabled(async (context) => {
        const { deleteDoc } = await import("firebase/firestore");
        await deleteDoc(doc(context.firestore(), "deck", "parent"));
      });
      replaceRemoteDecks([createDeck({ id: "stale", uid })]);
    } else replaceRemoteCards([createCard({ id: "stale", uid, deckId: "parent" })]);
    // When: Subscribe to this previously unsynchronized owner's empty result.
    const observer = start(kind);
    await ready(observer);
    // Then: Empty results remove the old content and report normal completion without failure.
    expect(view(kind)).toEqual([]);
    expect(observer.error).not.toHaveBeenCalled();
  });

  // @case FIRESTORE-SNAPSHOT-02 snapshot 2 read normal
  // @title initially exposes only active documents
  // @anchor active-initial-snapshot
  it.each(kinds)("FIRESTORE-SNAPSHOT-02 initially exposes only active %s documents", async (kind) => {
    // Given: Owned A and B are active while C is logically deleted.
    await prepare(kind);
    await seed(kind, "a", data(kind, "a", "A"));
    await seed(kind, "b", data(kind, "b", "B"));
    await seed(kind, "c", { ...data(kind, "c", "C"), deletedAt: 100 });
    // When: Receive the owner's first result.
    const observer = start(kind);
    await ready(observer);
    // Then: Only A and B are visible, with their saved display values and no error.
    const expected = [
      { id: "a", display: "A" },
      { id: "b", display: "B" },
    ];
    await received(kind, expected);
    expect(observer.error).not.toHaveBeenCalled();
  });

  // @case FIRESTORE-SNAPSHOT-03 snapshot 3 read normal
  // @title excludes documents that keep legacy isPublic and are owned by someone else
  // @anchor owner-isolation
  it.each(kinds)(
    "FIRESTORE-SNAPSHOT-03 excludes %s documents that keep legacy isPublic and are owned by someone else",
    async (kind) => {
      // Given: A belongs to this owner. B belongs to another owner whose Deck keeps legacy isPublic: true.
      await prepare(kind);
      await seed("deck", "other-parent", { ...data("deck", "other-parent", "Other", "other"), isPublic: true });
      await seed(kind, "a", data(kind, "a", "A"));
      await seed(kind, "b", { ...data(kind, "b", "B", "other"), ...(kind === "deck" ? { isPublic: true } : {}) });
      // When: Subscribe to this owner's data using their real non-anonymous authentication.
      const observer = start(kind);
      await ready(observer);
      // Then: Legacy isPublic does not add another owner's B to the owner-scoped result.
      const expected = [{ id: "a", display: "A" }];
      await received(kind, expected);
      expect(observer.error).not.toHaveBeenCalled();
    }
  );

  // @case FIRESTORE-SNAPSHOT-04 snapshot 4 batch normal
  // @title removes a deleted document without affecting other items
  // @anchor physical-deletion
  // | Initial data | Deleted | Remaining |
  // | --- | --- | --- |
  // | A and B | A | B |
  // | A | A | None |
  it.each(kinds.flatMap((kind) => [true, false].map((keepB) => ({ kind, keepB }))))(
    "FIRESTORE-SNAPSHOT-04 removes a tombstoned $kind and preserves another item (keepB=$keepB)",
    async ({ kind, keepB }) => {
      // Given: The owner has received A and optionally B from the real subscription.
      await prepare(kind);
      await seed(kind, "a", data(kind, "a", "A"));
      if (keepB) await seed(kind, "b", data(kind, "b", "B"));
      const observer = start(kind);
      await ready(observer);
      const expected = [{ id: "a", display: "A" }, ...(keepB ? [{ id: "b", display: "B" }] : [])];
      await received(kind, expected);
      // When: Another authenticated client logically deletes A.
      await updateDoc(doc(remote, kind, "a"), { deletedAt: 100, updatedAt: serverTimestamp() });
      // Then: A disappears after delivery and surviving B retains its saved display value.
      await received(
        kind,
        expected.filter(({ id }) => id !== "a")
      );
      expect(observer.error).not.toHaveBeenCalled();
    }
  );

  // @case FIRESTORE-SNAPSHOT-05 snapshot 5 batch normal
  // @title receives remote creation and editing through one subscription
  // @anchor remote-client-updates
  // | Initial data | Remote operation | Expected result |
  // | --- | --- | --- |
  // | Missing A | Create A with Before | A with Before |
  // | A with Before | Update A to After | A with After only |
  it.each(kinds)(
    "FIRESTORE-SNAPSHOT-05 receives remote %s creation and editing through one subscription",
    async (kind) => {
      // Given: The initial subscription has completed before A exists.
      await prepare(kind);
      const observer = start(kind);
      await ready(observer);
      const baseline: { id: string; display: string }[] = [];
      await received(kind, baseline);
      // When: An independent owner client creates A with Before content.
      await setDoc(doc(remote, kind, "a"), data(kind, "a", "Before"));
      // Then: The existing subscription receives A exactly once.
      await received(kind, [{ id: "a", display: "Before" }, ...baseline]);
      // When: The same independent client changes A to After.
      await updateDoc(doc(remote, kind, "a"), {
        [kind === "card" ? "frontText" : "name"]: "After",
        updatedAt: serverTimestamp(),
      });
      // Then: A has its new value without restarting the subscription or duplicating its identity.
      await received(kind, [{ id: "a", display: "After" }, ...baseline]);
      expect(observer.error).not.toHaveBeenCalled();
    }
  );

  // @case FIRESTORE-SNAPSHOT-06 snapshot 6 read error
  // @title preserves the complete previous result after an invalid batch
  // @anchor invalid-document
  it.each(kinds)(
    "FIRESTORE-SNAPSHOT-06 preserves the complete previous %s result after an invalid batch",
    async (kind) => {
      // Given: A with Before content has been received and the subscription remains active.
      await prepare(kind);
      await seed(kind, "a", data(kind, "a", "Before"));
      const observer = start(kind);
      await ready(observer);
      const expected = [{ id: "a", display: "Before" }];
      await received(kind, expected);
      observer.ready.mockClear();
      // When: The data source atomically changes A and adds malformed B.
      await environment.withSecurityRulesDisabled(async (context) => {
        const batch = writeBatch(context.firestore() as unknown as Firestore);
        batch.update(doc(context.firestore(), kind, "a"), {
          [kind === "card" ? "frontText" : "name"]: "After",
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(context.firestore(), kind, "b"), {
          ...data(kind, "b"),
          [kind === "card" ? "tags" : "name"]: null,
        });
        await batch.commit();
      });
      // Then: Validation identifies B, preserves the entire previous result, and reports no normal completion.
      await vi.waitFor(() => expect(observer.error).toHaveBeenCalled(), { timeout: 10000 });
      expect(observer.error).toHaveBeenCalledWith(expect.objectContaining({ documentId: "b", collectionName: kind }));
      expect(view(kind)).toEqual(expected);
      expect(observer.ready).not.toHaveBeenCalled();
    }
  );

  // @case FIRESTORE-SNAPSHOT-07 snapshot 7 read error
  // @title recovers malformed content without resubscribing
  // @anchor validation-recovery
  it.each(kinds)("FIRESTORE-SNAPSHOT-07 recovers malformed %s content without resubscribing", async (kind) => {
    // Given: The live subscription has rejected B's malformed stored content.
    await prepare(kind);
    await seed(kind, "b", { ...data(kind, "b"), [kind === "card" ? "tags" : "name"]: null });
    const observer = start(kind);
    await vi.waitFor(() => expect(observer.error).toHaveBeenCalled(), { timeout: 10000 });
    const previousErrors = observer.error.mock.calls.length;
    // When: Another client repairs B to a valid empty tag list or Recovered name.
    await updateDoc(doc(remote, kind, "b"), {
      [kind === "card" ? "tags" : "name"]: kind === "card" ? [] : "Recovered",
      updatedAt: serverTimestamp(),
    });
    // Then: The same subscription becomes ready with B and emits no new validation error for that result.
    await ready(observer);
    await received(kind, [{ id: "b", display: kind === "card" ? "b" : "Recovered" }]);
    expect(observer.error).toHaveBeenCalledTimes(previousErrors);
  });

  // @case FIRESTORE-SNAPSHOT-08 snapshot 8 read error
  // @title reports forbidden private access without exposing data
  // @anchor permission-denied
  it.each(kinds)("FIRESTORE-SNAPSHOT-08 reports forbidden private %s access without exposing data", async (kind) => {
    // Given: Another owner has private data that this fresh receiving client has never cached.
    await prepare(kind);
    await seed("deck", "other-parent", data("deck", "other-parent", "Private", "other"));
    await seed(kind, "private", data(kind, "private", "Secret", "other"));
    if (kind === "deck") clearRemoteDecks();
    // When: The authenticated receiver subscribes to the other owner's private scope.
    const observer = start(kind, "other");
    // Then: Rules report permission-denied and no private display content is exposed.
    await vi.waitFor(
      () => expect(observer.error).toHaveBeenCalledWith(expect.objectContaining({ code: "permission-denied" })),
      { timeout: 10000 }
    );
    expect(view(kind)).toEqual([]);
  });

  // @case FIRESTORE-SNAPSHOT-09 snapshot 9 read normal
  // @title ignores delivered remote changes after stopping
  // @anchor unsubscribe
  // @related [FIRESTORE-SUBSCRIPTIONS-03](./subscriptions.md#firestore-subscriptions-03)
  it.each(kinds)("FIRESTORE-SNAPSHOT-09 ignores delivered remote %s changes after stopping", async (kind) => {
    // Given: A Before result has been received and its subscription is then stopped.
    await prepare(kind);
    await seed(kind, "a", data(kind, "a", "Before"));
    const observer = start(kind);
    await ready(observer);
    const expected = [{ id: "a", display: "Before" }];
    await received(kind, expected);
    observer.stop();
    const completed = observer.ready.mock.calls.length;
    const failed = observer.error.mock.calls.length;
    // When: Another client edits A, and an independent listener on the receiver observes the server result.
    const arrived = arrival(kind, "a", "After");
    await updateDoc(doc(remote, kind, "a"), {
      [kind === "card" ? "frontText" : "name"]: "After",
      updatedAt: serverTimestamp(),
    });
    await arrived;
    // Then: The stopped subscription preserves Before and emits no completion or failure for that delivered change.
    expect(view(kind)).toEqual(expected);
    expect(observer.ready).toHaveBeenCalledTimes(completed);
    expect(observer.error).toHaveBeenCalledTimes(failed);
  });

  // @case FIRESTORE-SNAPSHOT-10 snapshot 10 read normal
  // @title receives stopped changes after resubscribing
  // @anchor resubscribe
  it.each(kinds)("FIRESTORE-SNAPSHOT-10 receives stopped %s changes after resubscribing", async (kind) => {
    // Given: A and B have been received before stopping the subscription.
    await prepare(kind);
    await seed(kind, "a", data(kind, "a", "Before"));
    await seed(kind, "b", data(kind, "b", "B"));
    const observer = start(kind);
    await ready(observer);
    await received(kind, [
      { id: "a", display: "Before" },
      { id: "b", display: "B" },
    ]);
    observer.stop();
    const batch = writeBatch(remote);
    batch.update(doc(remote, kind, "a"), {
      [kind === "card" ? "frontText" : "name"]: "After",
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(remote, kind, "b"), { deletedAt: 100, updatedAt: serverTimestamp() });
    batch.set(doc(remote, kind, "c"), data(kind, "c", "C"));
    await batch.commit();
    // When: Resubscribe to the same owner's current server result.
    const resumed = start(kind);
    await ready(resumed);
    // Then: Saved A and C replace old A and deleted B, with no subscription failure.
    await received(kind, [
      { id: "a", display: "After" },
      { id: "c", display: "C" },
    ]);
    expect(resumed.error).not.toHaveBeenCalled();
  });

  // @case FIRESTORE-SNAPSHOT-11 snapshot 11 read error
  // @title rejects an invalid initial result without partial completion
  it.each(kinds)(
    "FIRESTORE-SNAPSHOT-11 rejects an invalid initial %s result without partial completion",
    async (kind) => {
      // Given: Valid A and malformed B exist, with no previously received successful result.
      await prepare(kind);
      await seed(kind, "a", data(kind, "a", "A"));
      await seed(kind, "b", { ...data(kind, "b"), [kind === "card" ? "tags" : "name"]: null });
      if (kind === "deck") clearRemoteDecks();
      // When: Start the owner's first subscription.
      const observer = start(kind);
      // Then: B is identified as invalid, neither partial A nor B is exposed, and loading does not complete successfully.
      await vi.waitFor(() => expect(observer.error).toHaveBeenCalled(), { timeout: 10000 });
      expect(observer.error).toHaveBeenCalledWith(expect.objectContaining({ documentId: "b", collectionName: kind }));
      expect(view(kind)).toEqual([]);
      expect(observer.ready).not.toHaveBeenCalled();
    }
  );
});
