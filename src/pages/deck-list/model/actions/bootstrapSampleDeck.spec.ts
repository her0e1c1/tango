import type { Card } from "@/entities/card";
import type { Deck, RemoteDeckCreateInput } from "@/entities/deck";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDeck } from "@/test/factories";

const repository = vi.hoisted(() => ({
  uid: "uid-a",
  cards: [] as Card[],
  decks: [] as Deck[],
  loadSample: true,
  createDeckError: false,
  createCardError: false,
}));
const toast = vi.hoisted(() => ({ show: vi.fn() }));
vi.mock("@/shared/ui/toast", () => ({ showToast: toast.show }));

vi.mock("@/shared/firebase", () => ({
  auth: {},
  db: {},
}));
vi.mock("@/entities/auth", () => ({ getAuthUid: () => repository.uid }));
vi.mock("@/entities/card", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/entities/card")>();
  return {
    ...actual,
    createCard: async (uid: string, card: Parameters<typeof actual.createCard>[1]) => {
      await Promise.resolve();
      if (repository.createCardError) throw new Error("Storage quota exceeded");
      const saved: Card = {
        ...card,
        uid,
        deletedAt: null,
        fsrs: null,
        createdAt: 0,
        updatedAt: 0,
      };
      repository.cards = [...repository.cards.filter(({ id }) => id !== saved.id), saved];
    },
    useCards: () => repository.cards,
  };
});
vi.mock("@/entities/deck", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/entities/deck")>();
  return {
    ...actual,
    createDeck: async (uid: string, deck: RemoteDeckCreateInput) => {
      await Promise.resolve();
      if (repository.createDeckError) throw new Error("Storage quota exceeded");
      const fields = {
        id: deck.id,
        name: deck.name,
        studyFilter: deck.studyFilter,
        category: deck.category ?? "",
        convertToBr: deck.convertToBr ?? false,
        createdAt: 0,
        updatedAt: 0,
      };
      const savedDeck: Deck = { ...fields, uid };
      repository.decks = [...repository.decks.filter(({ id }) => id !== savedDeck.id), savedDeck];
    },
    getDecks: () => repository.decks,
  };
});
vi.mock("@/entities/preference", () => ({
  updatePreferences: (preferences: { loadSample?: boolean }) => {
    if (preferences.loadSample !== undefined) repository.loadSample = preferences.loadSample;
  },
  getPreferences: () => ({ loadSample: repository.loadSample }),
}));

import { deckListStore } from "../store";
import { bootstrapSampleDeck } from "./bootstrapSampleDeck";

describe("bootstrapSampleDeck [DECK-IMPORT-07]", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    deckListStore.setState({ bootstrapStatus: "idle" });
    repository.uid = "uid-a";
    repository.cards = [];
    repository.decks = [];
    repository.loadSample = true;
    repository.createDeckError = false;
    repository.createCardError = false;
    toast.show.mockClear();
  });

  it("persists the sample locally without a signed-in user", async () => {
    // Given: Use this case's inputs and any shared test setup.
    repository.uid = "anonymous-uid";

    // When: Exercise `bootstrapSampleDeck` with the prepared inputs.
    await bootstrapSampleDeck();

    // Then: Verify the expected result in the assertions below.
    expect(repository.loadSample).toBe(false);
    expect(repository.decks).toEqual([
      expect.objectContaining({ id: `${repository.uid}-sample-v1`, name: "Sample Deck" }),
    ]);
    expect(repository.cards.length).toBeGreaterThan(0);
    expect(repository.cards.every((card) => card.deckId === `${repository.uid}-sample-v1`)).toBe(true);
  });

  it("preserves existing storage without adding a sample", async () => {
    // Given: Prepare `existingDeck` and any shared test state below.
    const existingDeck = createDeck({ id: "existing-deck", uid: repository.uid, name: "Existing Deck" });
    repository.decks = [existingDeck];

    // When: Exercise `bootstrapSampleDeck` with the prepared inputs.
    await bootstrapSampleDeck();

    // Then: Verify the expected result in the assertions below.
    expect(repository.decks).toEqual([existingDeck]);
    expect(repository.cards).toEqual([]);
    expect(repository.loadSample).toBe(true);
  });

  it("does not add a sample when automatic loading is disabled", async () => {
    // Given: Use this case's inputs and any shared test setup.
    repository.loadSample = false;

    // When: Exercise `bootstrapSampleDeck` with the prepared inputs.
    await bootstrapSampleDeck();

    // Then: Verify the expected result in the assertions below.
    expect(repository.decks).toEqual([]);
    expect(repository.cards).toEqual([]);
  });

  it("converges repeated bootstrap attempts and stays disabled after the sample is removed", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `bootstrapSampleDeck` with the prepared inputs.
    await Promise.all([bootstrapSampleDeck(), bootstrapSampleDeck()]);

    // Then: Verify the expected result in the assertions below.
    expect(repository.loadSample).toBe(false);
    expect(repository.decks).toHaveLength(1);
    expect(new Set(repository.cards.map((card) => card.uniqueKey)).size).toBe(repository.cards.length);

    repository.decks = [];
    repository.cards = [];
    // When: Exercise `bootstrapSampleDeck` with the prepared inputs.
    await bootstrapSampleDeck();

    // Then: Verify the expected result in the assertions below.
    expect(repository.decks).toEqual([]);
    expect(repository.cards).toEqual([]);
    expect(deckListStore.getState().bootstrapStatus).toBe("done");
  });

  it("sets error status on failure and allows retry", async () => {
    // Given: Use this case's inputs and any shared test setup.
    repository.createDeckError = true;
    // When: Exercise `bootstrapSampleDeck` with the prepared inputs.
    await bootstrapSampleDeck();

    // Then: Verify the expected result in the assertions below.
    expect(deckListStore.getState().bootstrapStatus).toBe("error");
    expect(repository.loadSample).toBe(true);
    // The empty list shows the failure, so a second notice would only repeat it.
    expect(toast.show).not.toHaveBeenCalled();

    repository.createDeckError = false;
    // When: Exercise `bootstrapSampleDeck` with the prepared inputs.
    await bootstrapSampleDeck();

    // Then: Verify the expected result in the assertions below.
    expect(deckListStore.getState().bootstrapStatus).toBe("done");
    expect(repository.loadSample).toBe(false);
    expect(repository.decks).toHaveLength(1);
  });

  it("notifies when only the deck was saved, because the list is no longer empty", async () => {
    // Given: The sample deck can be saved, but its cards cannot.
    repository.createCardError = true;

    // When: The sample is created.
    await bootstrapSampleDeck();

    // Then: The failure is announced once, since the list now shows the deck instead of the failure.
    expect(repository.decks).toHaveLength(1);
    expect(toast.show).toHaveBeenCalledExactlyOnceWith({ messageKey: "toast.saveFailure", tone: "error" });
  });
});
