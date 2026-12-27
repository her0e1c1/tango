import fs from "node:fs";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { beforeAll, beforeEach, afterAll, afterEach, describe, expect, it, vi } from "vitest";
import {
  disableNetwork,
  enableNetwork,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  waitForPendingWrites,
  type Firestore,
} from "firebase/firestore";
import { calculateFsrsState, getCards, deleteCard, editCard } from "@/entities/card";
import { startFirestoreSubscriptions } from "@/app/firestore-subscriptions";
import { createCard, createDeck } from "@/test/factories";

const connection = vi.hoisted(() => ({ db: undefined as unknown as Firestore, uid: "" }));
vi.mock("@/shared/firebase", () => ({
  auth: {
    get currentUser() {
      return { uid: connection.uid };
    },
  },
  get db() {
    return connection.db;
  },
}));

describe("Card FSRS persistence", () => {
  let environment: RulesTestEnvironment;
  let uid: string;
  let stop: () => void = () => undefined;
  const fsrs = calculateFsrsState(null, "easy", 1000);
  const seed = async (collectionName: string, id: string, data: object) =>
    environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), collectionName, id), { ...data, updatedAt: serverTimestamp() });
    });
  const start = (owner = uid) => {
    const subscription = startFirestoreSubscriptions(owner);
    stop = subscription.stop;
    return subscription.ready;
  };
  beforeAll(async () => {
    // Given: Establish the shared setup used by the following cases.
    environment = await initializeTestEnvironment({
      projectId: "test-card-fsrs",
      firestore: {
        rules: fs.readFileSync("firestore.rules", "utf8"),
        host: import.meta.env.VITE_DB_HOST,
        port: Number(import.meta.env.VITE_DB_PORT),
      },
    });
  });
  beforeEach(async () => {
    // Given: Reset the project, authenticate a unique owner and seed that owner's Deck with Rules disabled.
    await environment.clearFirestore();
    uid = crypto.randomUUID();
    connection.uid = uid;
    connection.db = environment
      .authenticatedContext(uid, { firebase: { sign_in_provider: "google.com", identities: {} } })
      .firestore() as unknown as Firestore;
    await seed("deck", "deck", { ...createDeck({ id: "deck", uid }), deletedAt: null });
  });
  afterEach(() => stop());
  afterAll(async () => {
    await environment.cleanup();
  });

  // @document integration/firestore/card-fsrs Card Fsrs Firestore Integration | Check that subscriptions deliver the correct learning state and reject unreadable records.
  // @case FIRESTORE-CARD-FSRS-01 card-fsrs 1 write normal
  it("[FIRESTORE-CARD-FSRS-01] restores null and rated Cards through one subscription", async () => {
    // Given: The owner has a saved unrated Card.
    await seed("card", "card", createCard({ id: "card", deckId: "deck", uid }));
    // When: Subscribe to Cards for the active owner.
    await start();
    // Then: The initial Card has no FSRS state.
    expect(getCards()).toMatchObject([{ id: "card", fsrs: null }]);
    // When: Save a rated FSRS state through the Card API.
    await editCard(uid, { id: "card", fsrs });
    // Then: The existing subscription delivers the saved rating and update time.
    await vi.waitFor(() => expect(getCards()).toMatchObject([{ id: "card", fsrs, updatedAt: expect.any(Number) }]));
  });
  // @case FIRESTORE-CARD-FSRS-02 card-fsrs 2 read normal
  it("[FIRESTORE-CARD-FSRS-02] restores only the active UID and clears Cards on stop", async () => {
    // Given: Two owners have distinct learning states.
    await seed("card", "card", createCard({ id: "card", deckId: "deck", uid, fsrs }));
    await seed("card", "foreign", createCard({ id: "foreign", uid: "other", fsrs }));
    // When: Subscribe to Cards for the active owner.
    await start();
    // Then: Only the active owner's Card and FSRS state are visible.
    expect(getCards()).toMatchObject([{ id: "card", fsrs }]);
    // When: Stop the active Card subscription.
    stop();
    // Then: The stopped subscription clears its received Cards.
    expect(getCards()).toEqual([]);
  });
  // @case FIRESTORE-CARD-FSRS-03 card-fsrs 3 read error
  // @title Rejects unreadable persisted FSRS without exposing partial Card data
  it.each([
    {},
    { ...fsrs, extra: true },
    ...[
      { difficulty: 0 },
      { difficulty: 11 },
      { state: "new" },
      { stability: 0 },
      { stability: Infinity },
      { stability: Number.NaN },
      { dueAt: -1 },
      { dueAt: 253402300800000 },
      { lastReviewedAt: 1.5 },
      { reps: 0 },
      { lapses: fsrs.reps + 1 },
      { learningSteps: 0.5 },
      { scheduledDays: 36501 },
    ].map((invalid) => ({ ...fsrs, ...invalid })),
  ])("[FIRESTORE-CARD-FSRS-03] rejects invalid persisted FSRS: %j", async (invalid) => {
    // Given: Independent persisted FSRS inputs are an empty object, an extra field, difficulty 0 or 11, state new, stability 0, Infinity or NaN, dueAt -1 or 253402300800000, lastReviewedAt 1.5, reps 0, lapses greater than reps, learningSteps 0.5, or scheduledDays 36501.
    await setDoc(doc(connection.db, "card", "card"), {
      ...createCard({ id: "card", deckId: "deck", uid }),
      fsrs: invalid,
      updatedAt: serverTimestamp(),
    });
    // When: Start a subscription with the invalid persisted FSRS fixture.
    // Then: Report the invalid state and leave Cards empty.
    await expect(start()).rejects.toBeDefined();
    expect(getCards()).toEqual([]);
  });
  // @case FIRESTORE-CARD-FSRS-04 card-fsrs 4 write normal
  it("[FIRESTORE-CARD-FSRS-04] hides deleted Card state without changing other Cards", async () => {
    // Given: An active card and a card marked as deleted have learning state.
    for (const id of ["first", "second"]) await seed("card", id, createCard({ id, deckId: "deck", uid, fsrs }));
    await start();
    // When: Logically delete the first Card through the Card API.
    await deleteCard(uid, "first");
    // Then: The deleted card is absent and the other state is unchanged.
    await vi.waitFor(() => expect(getCards().map((card) => card.id)).toEqual(["second"]));
    expect(getCards()[0]?.fsrs).toEqual(fsrs);
  });
  // @case FIRESTORE-CARD-FSRS-05 card-fsrs 5 read error
  it("[FIRESTORE-CARD-FSRS-05] surfaces a denied subscription", async () => {
    // Given: The current user cannot read another owner's cards.
    // When: Subscribe using an unauthorized owner.
    // Then: Report the denied subscription.
    await expect(start("another-owner")).rejects.toBeDefined();
  });
  // @case FIRESTORE-CARD-FSRS-06 card-fsrs 6 write normal
  it("[FIRESTORE-CARD-FSRS-06] preserves offline deletion after reconnect", async () => {
    // Given: A card is available before the connection is lost.
    await seed("card", "card", createCard({ id: "card", deckId: "deck", uid, fsrs }));
    await start();
    // When: Go offline and request deletion of the subscribed Card.
    await disableNetwork(connection.db);
    let settled = false;
    const deletion = deleteCard(uid, "card").then(() => {
      settled = true;
    });
    // Then: The confirmed Card remains visible and deletion has not completed offline.
    expect(getCards()).toMatchObject([{ id: "card", fsrs }]);
    expect(settled).toBe(false);
    // When: Reconnect and await the server-confirmed deletion.
    await enableNetwork(connection.db);
    await deletion;
    // Then: The deletion is retained and the card stays hidden.
    await vi.waitFor(() => expect(getCards()).toEqual([]));
    await waitForPendingWrites(connection.db);
    expect((await getDoc(doc(connection.db, "card", "card"))).data()?.deletedAt).toEqual(expect.any(Number));
  });
});
