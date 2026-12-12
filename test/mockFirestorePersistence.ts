import { vi } from "vitest";

vi.mock("@/entities/deck/api/firestore", async (original) => {
  const actual = await original<typeof import("@/entities/deck/api/firestore")>();
  const { deckStore } = await import("@/entities/deck/model/store");
  const { deckCreateSchema, deckEditSchema } = await import("@/entities/deck/model/schema");
  const { omitUndefined } = await import("@/shared/lib/omitUndefined");
  return {
    ...actual,
    createDeck: async (uid: string, input: unknown) => {
      await Promise.resolve();
      const deck = { ...deckCreateSchema.parse(input), uid, createdAt: Date.now(), updatedAt: Date.now() };
      deckStore.setState((state) => ({
        remoteDecks: [...state.remoteDecks.filter((value) => value.id !== deck.id), deck],
      }));
    },
    editDeck: async (uid: string, input: { id: string }) => {
      if (!uid || deckStore.getState().remoteDecks.find((deck) => deck.id === input.id)?.uid !== uid)
        throw new Error("Deck owner does not match the authenticated user");
      await Promise.resolve();
      deckStore.setState((state) => ({
        remoteDecks: state.remoteDecks.map((deck) =>
          deck.id !== input.id ? deck : { ...deck, ...omitUndefined(deckEditSchema.parse(input)) }
        ),
      }));
    },
    deleteDeck: async (uid: string, id: string) => {
      if (!uid || deckStore.getState().remoteDecks.find((deck) => deck.id === id)?.uid !== uid)
        throw new Error("Deck owner does not match the authenticated user");
      await Promise.resolve();
      deckStore.setState((state) => ({ remoteDecks: state.remoteDecks.filter((deck) => deck.id !== id) }));
    },
    subscribeDecks: () => () => undefined,
  };
});

vi.mock("@/entities/card/api/firestore", async (original) => {
  const actual = await original<typeof import("@/entities/card/api/firestore")>();
  const { applyCardChanges, cardStore } = await import("@/entities/card/model/store");
  const { createCardSchema } = await import("@/entities/card/model/schema");
  const operations = {
    ...actual,
    createCard: async (uid: string, input: import("@/entities/card").CardCreateCommand) => {
      await Promise.resolve();
      const card = {
        ...createCardSchema.parse({ uid, card: { ...input, uid } }).card,
        fsrs: null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      applyCardChanges([card]);
    },
    editCard: async (_uid: string, input: { id: string }) => {
      await Promise.resolve();
      const card = cardStore.getState().cardsById[input.id];
      if (card) applyCardChanges([{ ...card, ...input }]);
    },
    deleteCard: async (_uid: string, id: string) => {
      await Promise.resolve();
      applyCardChanges([], { removedCardIds: [id] });
    },
    subscribeCards: () => () => undefined,
  };
  return operations;
});

vi.mock("@/entities/study-session/api/firestore", async (original) => {
  const actual = await original<typeof import("@/entities/study-session/api/firestore")>();
  const { getStudySession } = await import("@/entities/study-session/model/store");
  const { planStudySessionChange } = await import("@/entities/study-session/model/progress");
  const { applyStudySessionResult, restoreStudySession } = await import("@/test/utils/entityFixtures");
  return {
    ...actual,
    startStudy: ({ deckId, cardOrderIds, uid, now = Date.now() }: Parameters<typeof actual.startStudy>[0]) => {
      const sessionId = crypto.randomUUID();
      restoreStudySession({
        sessionId,
        deckId,
        cardOrderIds: [...cardOrderIds],
        currentIndex: 0,
        lastStudiedAt: now,
        remote: { uid, startedAt: now },
      });
      return Promise.resolve(sessionId);
    },
    touchStudySession: (deckId: string) => {
      const current = getStudySession(deckId);
      if (current) restoreStudySession({ ...current, lastStudiedAt: Date.now() });
      return Promise.resolve();
    },
    setStudySessionIndex: (deckId: string, currentIndex: number) => {
      const session = getStudySession(deckId);
      const change = session && planStudySessionChange(session, { type: "MOVE", index: currentIndex });
      if (change) restoreStudySession({ ...change.session, lastStudiedAt: Date.now() });
      return Promise.resolve(!!change);
    },
    abandonStudySession: (deckId: string) => {
      const session = getStudySession(deckId);
      const change = session && planStudySessionChange(session, { type: "ABANDON" });
      if (change) applyStudySessionResult(change.session, change.endReason);
      return Promise.resolve();
    },
  };
});
