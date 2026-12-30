import fs from "node:fs";
import os from "node:os";
import { Worker } from "node:worker_threads";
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
  setLogLevel,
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
  async function loaded(ids: string[]) {
    await vi.waitFor(() => expect(getCards().map(({ id }) => id)).toEqual(ids), { timeout: 10000 });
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


  const summary: Record<string, { runs: number; stuck: number; kinds: Record<string, number>; shown: number }> = {};
  afterAll(() => console.log(`DIAG-SUMMARY ${JSON.stringify(summary, null, 1)}`));
  const original = QuerySnapshot.prototype.docChanges;
  const variants = [
    ...Array.from({ length: 100 }, (_, i) => ["nowrite", i] as const),
    ...Array.from({ length: 700 }, (_, i) => ["live", i] as const),
    ...Array.from({ length: 700 }, (_, i) => ["live-busy", i] as const),
  ];
  const workers: Worker[] = [];
  afterAll(() => Promise.all(workers.map((worker) => worker.terminate())));
  it.each(variants)("DIAG %s %i", { timeout: 20000 }, async (variant, index) => {
    if (variant === "live-busy" && workers.length === 0)
      for (const _ of os.cpus())
        workers.push(
          new Worker("setInterval(()=>{const e=performance.now()+Math.random()*30;while(performance.now()<e);},5)", { eval: true })
        );
    const trace: string[] = [];
    const t0 = performance.now();
    const note = (text: string) => trace.push(`${(performance.now() - t0).toFixed(0)} ${text}`);
    await seed([card("old")]);
    start();
    await loaded(["old"]);
    await checkpoint(1000);
    stop();
    await seed([
      { ...card("old", 2000), frontText: "edited" },
      { ...card("invalid", 2000), fsrs: {} as never },
    ]);
    vi.spyOn(QuerySnapshot.prototype, "docChanges").mockImplementation(function (this: QuerySnapshot, options) {
      const result = original.call(this, options);
      note(
        `SNAP fromCache=${this.metadata.fromCache} pending=${this.metadata.hasPendingWrites} docs=${this.docs.map((d) => d.id).join("+")} changes=${result
          .map((c) => `${c.type}:${c.doc.id}@${String((c.doc.data().updatedAt as Timestamp | null)?.toMillis())}`)
          .join(",")}`
      );
      return result;
    } as typeof original);
    vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => {
      note(`LOG ${args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ").slice(0, 700)}`);
    });
    start();
    await vi.waitFor(() => expect(errors.length).toBeGreaterThan(0));
    await disableNetwork(connection.db);
    note("OFFLINE");
    let rejected: Promise<unknown> = Promise.resolve();
    if (variant !== "nowrite") {
      rejected = updateDoc(doc(connection.db, "card", "old"), {
        frontText: "pending",
        createdAt: -1,
        updatedAt: serverTimestamp(),
      }).catch((error: unknown) => note(`REJECTED ${String((error as { code: string }).code)}`));
      await localPending();
    }
    await seed([card("old", 500), card("invalid", 3000)]);
    note("ENABLE");
    await enableNetwork(connection.db);
    await rejected;
    let kind = "ok";
    await vi
      .waitFor(() => expect(getCards().map(({ id }) => id)).toEqual(["invalid", "old"]), { timeout: 1500 })
      .catch(() => (kind = "stuck"));
    if (kind === "ok")
      await vi
        .waitFor(async () => expect((await readReplica()).metadata.lastUpdatedAt).toBe(3000), { timeout: 1000 })
        .catch(() => (kind = "checkpoint"));
    setLogLevel("error");
    vi.restoreAllMocks();
    const entry = (summary[variant] ??= { runs: 0, stuck: 0, kinds: {}, shown: 0 });
    entry.runs += 1;
    const from = trace.findIndex((line) => line.endsWith("OFFLINE"));
    const order = trace
      .slice(from)
      .filter((line) => / (SNAP|REJECTED)/.test(line))
      .map((line) => line.replace(/^\d+ /, "").replace(/old@\d{13}/g, "old@now"))
      .join(" | ");
    const key = `${kind} :: ${order}`;
    entry.kinds[key] = (entry.kinds[key] ?? 0) + 1;
    if (entry.kinds[key] === 1 && (kind !== "ok" || index === 0) && entry.shown < 4) {
      entry.shown += 1;
      console.log(`DIAG-TRACE ${variant} ${index} ${kind} errors=${errors.length}\n${trace.slice(from).join("\n")}\nDIAG-END`);
    }
  });
});
