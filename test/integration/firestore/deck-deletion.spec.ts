import fs from "node:fs";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, serverTimestamp, writeBatch, type DocumentData, type Firestore } from "firebase/firestore";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { deleteDeck } from "@/entities/deck";
import { createCard, createDeck } from "@/test/factories";

const client = vi.hoisted(() => ({ db: undefined as unknown as Firestore }));
vi.mock("@/shared/firebase", () => ({
  get db() {
    return client.db;
  },
  auth: { currentUser: { uid: "intruder", isAnonymous: false } },
}));

describe("Deck deletion authorization", () => {
  let environment: RulesTestEnvironment;
  beforeAll(async () => {
    // Given: Use the repository's real Rules in a dedicated emulator project.
    environment = await initializeTestEnvironment({
      projectId: "test-deck-deletion",
      firestore: {
        rules: fs.readFileSync("firestore.rules", "utf8"),
        host: import.meta.env.VITE_DB_HOST,
        port: Number(import.meta.env.VITE_DB_PORT),
      },
    });
  });
  afterAll(async () => environment.cleanup());

  // @document integration/firestore/deck Deck Firestore Integration | Check deck creation, partial updates and parent-only deletion while preserving child cards. [DECK-MANAGEMENT-01](../../e2e/deck-management.md#deck-management-01) [DECK-MANAGEMENT-02](../../e2e/deck-management.md#deck-management-02) [DECK-MANAGEMENT-05](../../e2e/deck-management.md#deck-management-05) [AGENTS](./AGENTS.md#共通前提)
  // @case FIRESTORE-DECK-06 deck 6 write error
  it("FIRESTORE-DECK-06 leaves the parent and children unchanged when deleting the parent is forbidden", async () => {
    // Given: Another account owns the active Deck and two active Cards, with every saved value recorded.
    await environment.clearFirestore();
    client.db = environment
      .authenticatedContext("intruder", { firebase: { sign_in_provider: "google.com", identities: {} } })
      .firestore() as unknown as Firestore;
    const paths = [
      ["deck", "protected"],
      ["card", "first"],
      ["card", "second"],
    ] as const;
    const readSaved = async () => {
      let saved: (DocumentData | undefined)[] = [];
      await environment.withSecurityRulesDisabled(async (context) => {
        saved = await Promise.all(
          paths.map(async ([collection, id]) => (await getDoc(doc(context.firestore(), collection, id))).data())
        );
      });
      return saved;
    };
    await environment.withSecurityRulesDisabled(async (context) => {
      const batch = writeBatch(context.firestore() as unknown as Firestore);
      batch.set(doc(context.firestore(), "deck", "protected"), {
        ...createDeck({ id: "protected", uid: "owner", name: "Protected Deck" }),
        deletedAt: null,
        updatedAt: serverTimestamp(),
      });
      for (const id of ["first", "second"])
        batch.set(doc(context.firestore(), "card", id), {
          ...createCard({ id, uid: "owner", deckId: "protected", frontText: `Question ${id}`, tags: [id] }),
          updatedAt: serverTimestamp(),
        });
      await batch.commit();
    });
    const before = await readSaved();

    // When: Attempt the public parent-only deletion with the unauthorized account.
    const deletion = deleteDeck("intruder", "protected");

    // Then: Rules reject the operation and every original parent and child value remains unchanged.
    await expect(deletion).rejects.toMatchObject({ code: "permission-denied" });
    const after = await readSaved();
    expect(after).toEqual(before);
    expect(after.map((value) => value?.deletedAt)).toEqual([null, null, null]);
  });
});
