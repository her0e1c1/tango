import fs from "node:fs";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { IDBObjectStore } from "fake-indexeddb";
import {
  collection,
  disableNetwork,
  doc,
  enableNetwork,
  getDocs,
  getDocFromCache,
  onSnapshot,
  query,
  QuerySnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  waitForPendingWrites,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearRemoteCards,
  getCards,
  subscribeCards,
  calculateFsrsState,
  createCard as saveCard,
  editCard,
  deleteCard,
} from "@/entities/card";
import { restoreCardReplica, saveConfirmedCards } from "@/entities/card/api/replica";
import * as documents from "@/entities/card/api/document";
import * as store from "@/entities/card/model/store";
import { replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { createCard, createDeck } from "@/test/factories";

const connection = vi.hoisted(() => ({ db: undefined as unknown as Firestore, isAnonymous: false }));
vi.mock("@/shared/firebase", () => ({
  get db() {
    return connection.db;
  },
  auth: {
    get currentUser() {
      return { isAnonymous: connection.isAnonymous };
    },
  },
}));

async function replicaDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("tango-card-replica", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function readReplica() {
  const database = await replicaDatabase();
  try {
    const transaction = database.transaction(["cards", "metadata"]);
    const metadata = transaction.objectStore("metadata").get("replica");
    const cards = transaction.objectStore("cards").getAll();
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    return { metadata: metadata.result, cards: cards.result as ReturnType<typeof createCard>[] };
  } finally {
    database.close();
  }
}

describe("Card replica and Store deltas", () => {
  let environment: RulesTestEnvironment;
  let uid: string;
  let stops: (() => void)[];
  let errors: Error[];
  const start = () => stops.push(subscribeCards(uid, (error) => errors.push(error)));
  const stop = () => {
    for (const unsubscribe of stops) unsubscribe();
    stops = [];
  };
  const card = (id: string, updatedAt = 1000) => ({
    ...createCard({ id, uid, deckId: "deck", frontText: id }),
    updatedAt: Timestamp.fromMillis(updatedAt),
  });
  const cardWithDamagedFsrs = (id: string, damage: "missing" | "invalid") => {
    const value = { ...card(id), fsrs: {} as never };
    if (damage === "missing") Reflect.deleteProperty(value, "fsrs");
    return value;
  };
  async function subscribeCachedAnonymousCards() {
    connection.isAnonymous = true;
    await getDocs(query(collection(connection.db, "card"), where("uid", "==", uid)));
    await disableNetwork(connection.db);
    await new Promise<void>((resolve, reject) =>
      stops.push(
        subscribeCards(
          uid,
          (error) => {
            errors.push(error);
            reject(error);
          },
          resolve
        )
      )
    );
  }
  const seed = async (values: ReturnType<typeof card>[]) =>
    environment.withSecurityRulesDisabled(async (context) => {
      for (let offset = 0; offset < values.length; offset += 400) {
        const batch = writeBatch(context.firestore() as unknown as Firestore);
        for (const value of values.slice(offset, offset + 400))
          batch.set(doc(context.firestore(), "card", value.id), value);
        await batch.commit();
      }
    });
  async function loaded(ids: string[], timeout = 10000) {
    await vi.waitFor(() => expect(getCards().map(({ id }) => id)).toEqual(ids), { timeout });
  }
  async function checkpoint(value: number) {
    await vi.waitFor(async () => expect((await readReplica()).metadata.lastUpdatedAt).toBe(value));
  }
  async function localPending() {
    await new Promise<void>((resolve, reject) => {
      const unsubscribe = onSnapshot(
        query(collection(connection.db, "card"), where("uid", "==", uid)),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (snapshot.metadata.hasPendingWrites) {
            unsubscribe();
            resolve();
          }
        },
        reject
      );
      stops.push(unsubscribe);
    });
  }
  beforeAll(async () => {
    // Given: Establish the shared setup used by the following cases.
    environment = await initializeTestEnvironment({
      projectId: "test-card-replica",
      firestore: {
        rules: fs.readFileSync("firestore.rules", "utf8"),
        host: import.meta.env.VITE_DB_HOST,
        port: Number(import.meta.env.VITE_DB_PORT),
      },
    });
  });
  beforeEach(async () => {
    // Given: The owner starts with a saved Deck and no Cards in memory.
    await environment.clearFirestore();
    uid = crypto.randomUUID();
    connection.isAnonymous = false;
    connection.db = environment
      .authenticatedContext(uid, {
        firebase: { sign_in_provider: "google.com", identities: {} },
      })
      .firestore() as unknown as Firestore;
    stops = [];
    errors = [];
    clearRemoteCards();
    replaceRemoteDecks([createDeck({ id: "deck", uid })]);
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "deck", "deck"), { ...createDeck({ id: "deck", uid }), deletedAt: null });
    });
  });
  afterEach(async () => {
    stop();
    vi.restoreAllMocks();
    await enableNetwork(connection.db);
    await waitForPendingWrites(connection.db);
  });
  afterAll(async () => environment.cleanup());

  // @document integration/firestore/card-replica Card Replica Firestore Integration | Check that regular accounts restore confirmed card data and anonymous accounts use local data with invalid cards isolated. [AGENTS](./AGENTS.md#共通前提)
  // @case FIRESTORE-CARD-REPLICA-01 card-replica 1 read normal
  it("[FIRESTORE-CARD-REPLICA-01] regular: resumes inclusively with stopped edits, creates and tombstones", async () => {
    // Given: A regular account has a confirmed local copy.
    await seed([card("a"), card("b"), card("unchanged"), card("boundary", 2000)]);
    start();
    await loaded(["a", "b", "boundary", "unchanged"]);
    await checkpoint(2000);
    // When: Stop, deliver same-boundary additions, edits and tombstones, then clear memory and resume.
    stop();
    await seed([
      card("same-ms", 2000),
      { ...card("a", 3000), frontText: "edited" },
      { ...card("b", 3000), deletedAt: 3000 },
      card("c", 3000),
    ]);
    clearRemoteCards();
    start();
    // Then: Restore the complete current set, retaining boundary and untouched Cards.
    await loaded(["a", "boundary", "c", "same-ms", "unchanged"]);
    await vi.waitFor(() => expect(getCards().find(({ id }) => id === "a")?.frontText).toBe("edited"));
    await checkpoint(3000);
    expect(errors).toEqual([]);
  });

  // @case FIRESTORE-CARD-REPLICA-02 card-replica 2 read error
  // @title Rebuilds missing, damaged or incompatible local replicas from confirmed Cards
  it.each(["missing", "lost-card", "corrupt", "version", "uid", "checkpoint"])(
    "[FIRESTORE-CARD-REPLICA-02] regular: full-syncs an unusable replica: %s",
    async (damage) => {
      // Given: Confirmed Cards old and new have checkpoint 2000. Independent replica defects are a missing database, a missing old Card, non-string old frontText, metadata version 99, owner UID foreign, or checkpoint 9000 beyond all stored Cards.
      await seed([card("old"), card("new", 2000)]);
      start();
      await loaded(["new", "old"]);
      await checkpoint(2000);
      stop();
      if (damage === "missing") {
        await new Promise<void>((resolve) => {
          indexedDB.deleteDatabase("tango-card-replica").onsuccess = () => resolve();
        });
      } else {
        const database = await replicaDatabase();
        const transaction = database.transaction(["cards", "metadata"], "readwrite");
        if (damage === "lost-card") transaction.objectStore("cards").delete("old");
        if (damage === "corrupt") transaction.objectStore("cards").put({ id: "old", frontText: 42 });
        if (damage === "version" || damage === "uid" || damage === "checkpoint")
          transaction.objectStore("metadata").put(
            {
              uid: damage === "uid" ? "foreign" : uid,
              version: damage === "version" ? 99 : 1,
              count: 2,
              lastUpdatedAt: damage === "checkpoint" ? 9000 : 2000,
            },
            "replica"
          );
        await new Promise<void>((resolve) => {
          transaction.oncomplete = () => resolve();
        });
        database.close();
      }
      // When: Subscribe again.
      clearRemoteCards();
      start();
      // Then: Both old and new Cards are recovered, checkpoint 2000 is restored, and no subscription error is reported for any replica defect.
      await loaded(["new", "old"]);
      await checkpoint(2000);
      expect(errors).toEqual([]);
    }
  );

  // @case FIRESTORE-CARD-REPLICA-03 card-replica 3 read error
  // @title Preserves confirmed Cards across pending and rejected creates, edits and deletions
  it.each(["edit", "create", "tombstone"])(
    "[FIRESTORE-CARD-REPLICA-03] regular: ignores a pending and rejected %s",
    async (kind) => {
      // Given: A regular account has confirmed Cards old and boundary with checkpoint 2000. Independent cases attempt a pending edit, creation, or tombstone before server rejection.
      await seed([card("old"), card("boundary", 2000)]);
      start();
      await loaded(["boundary", "old"]);
      await checkpoint(2000);
      stop();
      start();
      await loaded(["boundary", "old"]);
      await disableNetwork(connection.db);
      // Changing the immutable creation time makes Rules reject without changing the owner/query match.
      // When: Issue an offline create, edit, or tombstone that Rules will reject.
      const pending =
        kind === "create"
          ? setDoc(doc(connection.db, "card", "ghost"), {
              ...card("ghost"),
              deckId: "missing",
              updatedAt: serverTimestamp(),
            })
          : updateDoc(doc(connection.db, "card", "old"), {
              createdAt: -1,
              updatedAt: serverTimestamp(),
              ...(kind === "edit" ? { frontText: "pending" } : { deletedAt: 3000 }),
            });
      const rejected = pending.catch((error: unknown) => error);
      await localPending();
      // Then: Neither the pending nor rejected state replaces confirmed data.
      expect(getCards().map(({ frontText }) => frontText)).toEqual(["boundary", "old"]);
      expect((await readReplica()).cards.map(({ frontText }) => frontText).sort()).toEqual(["boundary", "old"]);
      // When: Reconnect so Rules evaluate the pending write.
      await enableNetwork(connection.db);
      // Then: Rules reject the write and both original Cards remain loaded.
      await expect(rejected).resolves.toMatchObject({ code: "permission-denied" });
      await waitForPendingWrites(connection.db);
      await loaded(["boundary", "old"]);
      // When: Stop the subscription and restore its confirmed replica.
      stop();
      // Then: The restored replica contains only the original confirmed Cards.
      expect((await restoreCardReplica(uid))?.cards.map(({ frontText }) => frontText).sort()).toEqual([
        "boundary",
        "old",
      ]);
    }
  );

  // @case FIRESTORE-CARD-REPLICA-04 card-replica 4 read error
  it("[FIRESTORE-CARD-REPLICA-04] regular: restores confirmed state after pending, stop, reject, restart", async () => {
    // Given: A change is awaiting server confirmation.
    await seed([card("old"), card("boundary", 2000)]);
    start();
    await loaded(["boundary", "old"]);
    await checkpoint(2000);
    await disableNetwork(connection.db);
    const rejected = updateDoc(doc(connection.db, "card", "old"), {
      frontText: "pending",
      createdAt: -1,
      updatedAt: serverTimestamp(),
    }).catch((error: unknown) => error);
    await localPending();
    // When: Stop the subscription and reconnect while the invalid edit is pending.
    stop();
    await enableNetwork(connection.db);
    // Then: Rules reject the edit before the subscription restarts.
    await expect(rejected).resolves.toMatchObject({ code: "permission-denied" });
    // When: Resume after discarding the in-memory Cards.
    clearRemoteCards();
    start();
    // Then: Restore the previously confirmed Card in both memory and replica.
    await loaded(["boundary", "old"]);
    expect(getCards().find(({ id }) => id === "old")?.frontText).toBe("old");
    expect((await readReplica()).cards.find(({ id }) => id === "old")?.frontText).toBe("old");
  });

  // @case FIRESTORE-CARD-REPLICA-05 card-replica 5 read error
  // @title Recovers the complete unapplied Card window after malformed data is repaired
  it.each(["repair", "offline", "live", "cached"])(
    "[FIRESTORE-CARD-REPLICA-05] regular: retries the complete unapplied window: %s",
    { repeats: 199 },
    async (source) => {
      // Given: An update includes an invalid card.
      await seed([card("old")]);
      start();
      await loaded(["old"]);
      await checkpoint(1000);
      stop();
      await seed([
        { ...card("old", 2000), frontText: "edited" },
        { ...card("invalid", 2000), fsrs: {} as never },
      ]);
      if (source === "cached") {
        await getDocs(query(collection(connection.db, "card"), where("uid", "==", uid)));
        await disableNetwork(connection.db);
      }
      const changes = vi.spyOn(QuerySnapshot.prototype, "docChanges");
      // When: Resume into the malformed window, reconnecting after the cached result for that row.
      start();
      if (source === "cached") {
        await vi.waitUntil(() =>
          changes.mock.contexts.some((snapshot) => snapshot instanceof QuerySnapshot && snapshot.metadata.fromCache)
        );
        await enableNetwork(connection.db);
      }
      // Then: Validation reports the malformed Card while the preceding data and checkpoint remain intact.
      await vi.waitFor(() => expect(errors.length).toBeGreaterThan(0));
      changes.mockRestore();
      expect(getCards().map(({ frontText }) => frontText)).toEqual(["old"]);
      await checkpoint(1000);
      const writes = source === "live" || source === "cached";
      let rejection: unknown;
      // When: Repair the invalid document online, while the device is offline, or while a write that Rules reject is pending.
      if (source === "repair") {
        await seed([card("invalid", 3000)]);
      } else {
        await disableNetwork(connection.db);
        const rejected = writes
          ? updateDoc(doc(connection.db, "card", "old"), {
              frontText: "pending",
              createdAt: -1,
              updatedAt: serverTimestamp(),
            }).catch((error: unknown) => error)
          : undefined;
        if (writes) await localPending();
        // Move the server document below the active query boundary. Without a pending write, the SDK looks it up
        // separately after reconnecting and reports the repaired Card as cached until the lookup finishes.
        await seed([card("old", 500), card("invalid", 3000)]);
        await enableNetwork(connection.db);
        rejection = await rejected;
      }
      const denied = expect.objectContaining({ code: "permission-denied" });
      // Then: All previously unapplied changes become visible together.
      expect(rejection).toEqual(writes ? denied : undefined);
      // Report the actual Cards before the five-second test limit hides them.
      await loaded(["invalid", "old"], 3000);
      await vi.waitFor(() => expect(getCards().find(({ id }) => id === "old")?.frontText).toBe("edited"));
      await checkpoint(3000);
    }
  );

  // @case FIRESTORE-CARD-REPLICA-06 card-replica 6 read normal
  it("[FIRESTORE-CARD-REPLICA-06] regular: cancels a restoring owner before switching UID", async () => {
    // Given: A previous owner's card data is still being restored.
    await seed([card("a")]);
    start();
    await loaded(["a"]);
    await checkpoint(1000);
    stop();
    const ready = vi.fn();
    // When: Cancel a restoring subscription and switch to a different owner.
    const unsubscribe = subscribeCards(uid, vi.fn(), ready);
    unsubscribe();
    uid = "second-owner";
    connection.db = environment
      .authenticatedContext(uid, { firebase: { sign_in_provider: "google.com" } })
      .firestore() as unknown as Firestore;
    replaceRemoteDecks([createDeck({ id: "deck", uid })]);
    await seed([card("b")]);
    start();
    // Then: Load only the new owner's Card without completing the canceled owner's readiness.
    await loaded(["b"]);
    expect(ready).not.toHaveBeenCalled();
    expect((await readReplica()).metadata.uid).toBe(uid);
  });

  // @case FIRESTORE-CARD-REPLICA-07 card-replica 7 read error
  it("[FIRESTORE-CARD-REPLICA-07] regular: aborts Card and checkpoint changes together", async () => {
    // Given: Confirmed cards and their last update time are saved together.
    await seed([card("old")]);
    start();
    await loaded(["old"]);
    await checkpoint(1000);
    stop();
    const put = IDBObjectStore.prototype.put;
    const failure = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
      this: IDBObjectStore,
      value,
      key
    ) {
      const request = key === undefined ? put.call(this, value) : put.call(this, value, key);
      if (this.name === "metadata") this.transaction.abort();
      return request;
    });
    // When: Save confirmed Cards while the metadata transaction is forced to abort.
    // Then: Reject the save and retain the previous replica and checkpoint.
    await expect(
      saveConfirmedCards(uid, [createCard({ id: "old", uid, frontText: "new", updatedAt: 2000 })], 2000, {
        replace: false,
        signal: new AbortController().signal,
      })
    ).rejects.toBeDefined();
    failure.mockRestore();
    // When: Clear memory and restore the replica after the aborted transaction.
    clearRemoteCards();
    const restored = await restoreCardReplica(uid);
    // Then: The previous data and timestamp remain consistent.
    expect(restored?.metadata).toMatchObject({ lastUpdatedAt: 1000 });
    expect(restored?.cards.map(({ frontText }) => frontText)).toEqual(["old"]);
  });

  // @case FIRESTORE-CARD-REPLICA-08 card-replica 8 read normal
  // @title Processes one changed Card while preserving the other 999 Cards
  it.each([
    { account: "regular", isAnonymous: false },
    { account: "anonymous", isAnonymous: true },
  ])(
    "[FIRESTORE-CARD-REPLICA-08] $account: processes only Card A's change among 1000 Cards",
    async ({ isAnonymous }) => {
      // Given: Independent regular-account and anonymous-account cases load Card A, Card B, and 998 other Cards.
      connection.isAnonymous = isAnonymous;
      const cardA = card("card-a");
      const cardB = card("card-b");
      const values = [
        cardA,
        cardB,
        ...Array.from({ length: 998 }, (_, index) => card(`card-other-${String(index).padStart(4, "0")}`)),
      ];
      await seed(values);
      start();
      await loaded(values.map(({ id }) => id));
      if (!isAnonymous) await checkpoint(1000);
      const unchanged = getCards().slice(1);
      const parse = vi.spyOn(documents, "parseCardDocument");
      const parseLocal = vi.spyOn(documents, "parseLocalCardDocuments");
      const apply = vi.spyOn(store, "applyCardChanges");
      const put = vi.spyOn(IDBObjectStore.prototype, "put");
      // When: Deliver a confirmed remote edit to Card A only.
      await environment.withSecurityRulesDisabled(async (context) => {
        await updateDoc(doc(context.firestore(), "card", cardA.id), {
          frontText: "changed",
          updatedAt: serverTimestamp(),
        });
      });
      // Then: Only Card A is parsed and applied while the other 999 Cards retain their identities.
      await vi.waitFor(() => expect(getCards().find(({ id }) => id === cardA.id)?.frontText).toBe("changed"));
      expect(
        isAnonymous
          ? parseLocal.mock.calls.flatMap(([values]) => values.map(({ id }) => id))
          : parse.mock.calls.map(([id]) => id)
      ).toEqual([cardA.id]);
      expect(apply.mock.calls.flatMap(([cards]) => cards.map(({ id }) => id))).toEqual([cardA.id]);
      expect(put.mock.calls.filter(([value]) => "id" in value).map(([value]) => value.id)).toEqual(
        isAnonymous ? [] : [cardA.id]
      );
      const updated = getCards();
      expect(updated).toHaveLength(1000);
      for (const [index, card] of unchanged.entries()) expect(updated[index + 1]).toBe(card);
      expect((await indexedDB.databases()).map(({ name }) => name)).toEqual(isAnonymous ? [] : ["tango-card-replica"]);
    },
    20000
  );

  // @case FIRESTORE-CARD-REPLICA-09 card-replica 9 read normal
  it("[FIRESTORE-CARD-REPLICA-09] regular: keeps the checkpoint unchanged for cached and pending snapshots", async () => {
    // Given: A confirmed update time exists.
    await seed([card("old")]);
    start();
    await loaded(["old"]);
    await checkpoint(1000);
    stop();
    await disableNetwork(connection.db);
    // When: Clear memory, restore the cached subscription and request an offline edit.
    clearRemoteCards();
    await new Promise<void>((resolve, reject) => stops.push(subscribeCards(uid, reject, resolve)));
    const write = updateDoc(doc(connection.db, "card", "old"), { frontText: "pending", updatedAt: serverTimestamp() });
    await localPending();
    // Then: Keep the confirmed checkpoint and Card values while the edit is pending.
    await checkpoint(1000);
    expect(getCards()[0]?.frontText).toBe("old");
    expect((await readReplica()).cards[0]?.frontText).toBe("old");
    // When: Reconnect and await confirmation of the offline edit.
    await enableNetwork(connection.db);
    await write;
    // Then: The newly confirmed edit becomes visible.
    await vi.waitFor(() => expect(getCards()[0]?.frontText).toBe("pending"));
  });

  // @case FIRESTORE-CARD-REPLICA-10 card-replica 10 read normal
  it("[FIRESTORE-CARD-REPLICA-10] regular: applies FSRS only after the server acknowledgement", async () => {
    // Given: A regular account has an unrated Card and a confirmed local checkpoint.
    await seed([card("old")]);
    start();
    await loaded(["old"]);
    await checkpoint(1000);
    // When: Go offline and request an FSRS update before reconnecting below.
    await disableNetwork(connection.db);
    const fsrs = calculateFsrsState(null, "good", 1000);
    const write = updateDoc(doc(connection.db, "card", "old"), { fsrs, updatedAt: serverTimestamp() });
    await localPending();
    // Then: Memory and replica retain the unrated confirmed state while the write is pending.
    expect(getCards()[0]?.fsrs).toBeNull();
    expect((await readReplica()).cards[0]?.fsrs).toBeNull();
    // When: Reconnect and await acknowledgment of the FSRS write.
    await enableNetwork(connection.db);
    await write;
    // Then: Only the confirmed rating changes the card's learning state.
    await vi.waitFor(() => expect(getCards()[0]?.fsrs).toEqual(fsrs));
    expect((await readReplica()).cards[0]?.fsrs).toEqual(fsrs);
  });
  // @case FIRESTORE-CARD-REPLICA-11 card-replica 11 batch normal
  it("[FIRESTORE-CARD-REPLICA-11] anonymous: creates, edits, restores and tombstones Card A offline without a replica", async () => {
    // Given: An anonymous user is offline.
    connection.isAnonymous = true;
    const cardA = createCard({ id: "card-a", uid, deckId: "deck", frontText: "created" });
    await disableNetwork(connection.db);
    // When: Start the Card subscription and wait for initial readiness.
    await new Promise<void>((resolve, reject) => stops.push(subscribeCards(uid, reject, resolve)));
    // Then: The initial subscription contains no Cards.
    expect(getCards()).toEqual([]);

    // When: Create Card A while the anonymous SDK is offline.
    await saveCard(uid, cardA);
    // Then: Display Card A with the created text.
    await loaded([cardA.id]);
    expect(getCards()[0]?.frontText).toBe("created");

    // When: Edit Card A without reconnecting.
    await editCard(uid, { id: cardA.id, frontText: "edited" });
    // Then: Card A displays its edited local text.
    await vi.waitFor(() => expect(getCards()[0]?.frontText).toBe("edited"));

    // When: Stop the subscription, clear memory and restore from the anonymous SDK cache.
    stop();
    clearRemoteCards();
    await new Promise<void>((resolve, reject) => stops.push(subscribeCards(uid, reject, resolve)));
    // Then: The anonymous SDK cache restores the edited Card text.
    expect(getCards()[0]?.frontText).toBe("edited");

    // When: Logically delete Card A offline.
    await deleteCard(uid, cardA.id);
    // Then: Hide Card A without creating a replica database.
    await loaded([]);
    expect(await indexedDB.databases()).toEqual([]);
  });

  // @case FIRESTORE-CARD-REPLICA-12 card-replica 12 read error
  // @title Completes anonymous readiness while isolating all unreadable Cards
  it.each(["missing", "invalid"] as const)(
    "[FIRESTORE-CARD-REPLICA-12] anonymous: completes initial readiness with zero valid Cards and %s FSRS",
    async (damage) => {
      // Given: The only cached anonymous Card either omits fsrs or stores fsrs as an empty object. Each malformed state is an independent input.
      const cardA = cardWithDamagedFsrs("card-a", damage);
      await seed([cardA]);
      // When: Load the initial result.
      await subscribeCachedAnonymousCards();

      // Then: Loading completes with no valid cards and reports the invalid data.
      expect(getCards()).toEqual([]);
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([cardA.id]);
      expect((await getDocFromCache(doc(connection.db, "card", cardA.id))).data()?.fsrs).toEqual(cardA.fsrs);
      expect(errors).toEqual([]);
      expect(await indexedDB.databases()).toEqual([]);
    }
  );

  // @case FIRESTORE-CARD-REPLICA-13 card-replica 13 batch error
  // @title Repairs and re-isolates anonymous Card data without reverting another Card
  it.each(["missing", "invalid"] as const)(
    "[FIRESTORE-CARD-REPLICA-13] anonymous: repairs, re-isolates and repairs Card A with %s FSRS while updating Card B",
    async (damage) => {
      // Given: Anonymous Card A either omits fsrs or stores an empty FSRS object. Each unreadable state is tested independently while Card B has valid content.
      const cardA = card("card-a");
      const damagedCardA = cardWithDamagedFsrs(cardA.id, damage);
      const cardB = card("card-b");
      await seed([damagedCardA]);
      await subscribeCachedAnonymousCards();
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([cardA.id]);
      await enableNetwork(connection.db);

      // When: Repair Card A and add Card B in the same notification.
      await seed([cardA, cardB]);
      // Then: Display A and B without an invalid-Card diagnostic.
      await loaded([cardA.id, cardB.id]);
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([]);

      // When: Re-isolate Card A while publishing Card B's update.
      await seed([damagedCardA, { ...cardB, frontText: "changed" }]);
      // Then: Display only changed B and diagnose only A without repairing its saved FSRS.
      await loaded([cardB.id]);
      expect(getCards()[0]?.frontText).toBe("changed");
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([cardA.id]);
      expect((await getDocFromCache(doc(connection.db, "card", cardA.id))).data()?.fsrs).toEqual(damagedCardA.fsrs);

      // When: Repair Card A a second time.
      await seed([cardA]);
      // Then: Restore A without reverting B or retaining diagnostics.
      await loaded([cardA.id, cardB.id]);
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([]);
      expect(getCards().find(({ id }) => id === cardB.id)?.frontText).toBe("changed");
      expect(errors).toEqual([]);
      expect(await indexedDB.databases()).toEqual([]);
    }
  );

  // @case FIRESTORE-CARD-REPLICA-14 card-replica 14 batch error
  // @title Clears unreadable-Card diagnostics when repaired Cards are logically deleted
  it.each(["missing", "invalid"] as const)(
    "[FIRESTORE-CARD-REPLICA-14] anonymous: applies Card B's tombstone and clears Card A's %s FSRS diagnostic after a valid tombstone",
    async (damage) => {
      // Given: Anonymous Card A either omits fsrs or stores an empty FSRS object, while Card B is valid. Each unreadable A state is an independent input.
      const cardA = card("card-a");
      const damagedCardA = cardWithDamagedFsrs(cardA.id, damage);
      const cardB = card("card-b");
      await seed([damagedCardA, cardB]);
      await subscribeCachedAnonymousCards();
      expect(getCards().map(({ id }) => id)).toEqual([cardB.id]);
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([cardA.id]);
      await enableNetwork(connection.db);

      // When: Logically delete Card B.
      await seed([{ ...cardB, deletedAt: 2000 }]);
      // Then: Hide B, preserve its tombstone and retain A's diagnostic.
      await loaded([]);
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([cardA.id]);
      expect((await getDocFromCache(doc(connection.db, "card", cardB.id))).data()?.deletedAt).toBe(2000);

      // When: Repair Card A.
      await seed([cardA]);
      // Then: Display A and clear its diagnostic.
      await loaded([cardA.id]);
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([]);

      // When: Re-isolate Card A with the same damaged FSRS.
      await seed([damagedCardA]);
      // Then: Hide A and restore its diagnostic.
      await vi.waitFor(() => expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([cardA.id]));
      expect(getCards()).toEqual([]);

      // When: Replace the re-isolated Card A with a valid tombstone.
      await seed([{ ...cardA, deletedAt: 3000 }]);
      // Then: Clear A's diagnostic while keeping it hidden and preserving its tombstone.
      await vi.waitFor(() => expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([]));
      expect(getCards()).toEqual([]);
      expect((await getDocFromCache(doc(connection.db, "card", cardA.id))).data()?.deletedAt).toBe(3000);
      expect(errors).toEqual([]);
      expect(await indexedDB.databases()).toEqual([]);
    }
  );

  // @case FIRESTORE-CARD-REPLICA-15 card-replica 15 batch error
  // @title Clears anonymous Cards and unreadable-data diagnostics after physical deletion
  it.each(["missing", "invalid"] as const)(
    "[FIRESTORE-CARD-REPLICA-15] anonymous: removes Card A's %s FSRS diagnostic and Card B after physical deletion",
    async (damage) => {
      // Given: Anonymous Card A either omits fsrs or stores an empty FSRS object, while Card B is valid. Each invalid state is tested independently.
      const cardA = cardWithDamagedFsrs("card-a", damage);
      const cardB = card("card-b");
      await seed([cardA, cardB]);
      await subscribeCachedAnonymousCards();
      expect(getCards().map(({ id }) => id)).toEqual([cardB.id]);
      expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([cardA.id]);
      await enableNetwork(connection.db);

      // When: Physically delete A and B together through the external Rules-disabled setup context.
      await environment.withSecurityRulesDisabled(async (context) => {
        const batch = writeBatch(context.firestore() as unknown as Firestore);
        batch.delete(doc(context.firestore(), "card", cardA.id));
        batch.delete(doc(context.firestore(), "card", cardB.id));
        await batch.commit();
      });
      // Then: The removed cards and their diagnostics disappear.
      await vi.waitFor(() => {
        expect(getCards()).toEqual([]);
        expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([]);
      });
      expect(errors).toEqual([]);
      expect(await indexedDB.databases()).toEqual([]);
    }
  );

  // @case FIRESTORE-CARD-REPLICA-16 card-replica 16 read normal
  it("[FIRESTORE-CARD-REPLICA-16] anonymous: switches from UID A to UID B without old Cards, diagnostics or notifications", async () => {
    // Given: Two anonymous users have different cached cards.
    connection.isAnonymous = true;
    const uidA = uid;
    const uidB = crypto.randomUUID();
    await seed([card("card-a"), { ...card("card-b"), fsrs: {} as never }, { ...card("card-c"), uid: uidB }]);
    await getDocs(query(collection(connection.db, "card"), where("uid", "==", uid)));
    const receivingDbA = connection.db;
    const ready = vi.fn();
    stops.push(subscribeCards(uid, (error) => errors.push(error), ready));
    await loaded(["card-a"]);
    await vi.waitFor(() => expect([...store.cardStore.getState().invalidCards.keys()]).toEqual(["card-b"]));
    // When: Change the active user.
    stop();
    const readyCount = ready.mock.calls.length;
    uid = uidB;
    connection.db = environment
      .authenticatedContext(uid, { firebase: { sign_in_provider: "google.com", identities: {} } })
      .firestore() as unknown as Firestore;
    replaceRemoteDecks([createDeck({ id: "deck", uid })]);
    start();
    // Then: Display only UID B's Card and clear UID A's diagnostics.
    await loaded(["card-c"]);
    expect([...store.cardStore.getState().invalidCards.keys()]).toEqual([]);
    const state = store.cardStore.getState();
    // Observe arrival on the old receiving client before checking that its stopped subscriber stayed silent.
    const received = new Promise<void>((resolve, reject) =>
      stops.push(
        onSnapshot(
          doc(receivingDbA, "card", "card-a"),
          (snapshot) => {
            if (!snapshot.metadata.fromCache && snapshot.data()?.frontText === "late") resolve();
          },
          reject
        )
      )
    );
    // When: Deliver a late update for UID A and wait for arrival on its old receiving SDK.
    await seed([{ ...card("card-a"), uid: uidA, frontText: "late" }]);
    await received;
    // Then: Only the new account's cards and warnings remain.
    expect(store.cardStore.getState()).toBe(state);
    expect(ready).toHaveBeenCalledTimes(readyCount);
    expect(errors).toEqual([]);
  });

  // @case FIRESTORE-CARD-REPLICA-17 card-replica 17 read normal
  it("[FIRESTORE-CARD-REPLICA-17] anonymous: calls ready without reprocessing Card A on metadata-only notifications", async () => {
    // Given: A valid anonymous card is already visible.
    connection.isAnonymous = true;
    await seed([card("card-a")]);
    await getDocs(query(collection(connection.db, "card"), where("uid", "==", uid)));
    await disableNetwork(connection.db);
    const ready = vi.fn();
    stops.push(subscribeCards(uid, (error) => errors.push(error), ready));
    await vi.waitFor(() => expect(ready).toHaveBeenCalled());
    const readyCount = ready.mock.calls.length;
    const state = store.cardStore.getState();
    const parse = vi.spyOn(documents, "parseLocalCardDocuments");
    // When: Receive a metadata-only update.
    await enableNetwork(connection.db);
    // Then: Readiness is signaled and card content remains unchanged.
    await vi.waitFor(() => expect(ready.mock.calls.length).toBeGreaterThan(readyCount));
    expect(store.cardStore.getState()).toBe(state);
    expect(parse.mock.calls.flatMap(([values]) => values)).toEqual([]);
    expect(errors).toEqual([]);
    expect(await indexedDB.databases()).toEqual([]);
  });
});
