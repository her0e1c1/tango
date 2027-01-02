import "@/test/mockFirestorePersistence";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { replaceAuthSession } from "@/entities/auth";
import { createCard, createDeck } from "@/test/factories";
import { replaceRemoteCards, replaceRemoteDecks, startStudy } from "@/test/utils/entityFixtures";

const mocks = vi.hoisted(() => ({ saveStudyOperation: vi.fn() }));
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("./saveStudyOperation", () => ({ saveStudyOperation: mocks.saveStudyOperation }));

import { enterStudySessionPage } from "./enterStudySessionPage";
import { submitStudyAction } from "./submitStudyAction";

const uid = "user-1";
const deck = createDeck({ id: "deck-1", uid });
const card = createCard({ id: "card-1", deckId: deck.id, uid });

describe("submitStudyAction [PLAYWRIGHT-STUDY-SESSION-25]", () => {
  beforeEach(() => {
    // Given: A study session on the only Card of a loaded Deck.
    mocks.saveStudyOperation.mockReset().mockResolvedValue({ endReason: null });
    replaceAuthSession({ status: "authenticated", uid, isAnonymous: false, displayName: null });
    replaceRemoteDecks([deck]);
    replaceRemoteCards([card]);
    startStudy(deck.id, [card], { shuffled: false, maxNumberOfCardsToLearn: 0 }, uid);
    enterStudySessionPage(uid, deck.id);
  });

  it("saves a rating for the session's current Card", async () => {
    // When: The learner rates the Card.
    await submitStudyAction(deck.id, "RateGood");
    // Then: The rating is saved for that Card.
    expect(mocks.saveStudyOperation).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ cardId: card.id, rating: "good" }),
      expect.objectContaining({ deckId: deck.id })
    );
  });

  it.each([
    ["was deleted", () => replaceRemoteCards([])],
    ["belongs to another user", () => replaceRemoteCards([{ ...card, uid: "user-2" }])],
    ["has no loaded Deck", () => replaceRemoteDecks([])],
  ])("saves nothing when the current Card %s", async (_state, change) => {
    // Given: The Card stops being available after the session started.
    change();
    // When: The learner rates it.
    await submitStudyAction(deck.id, "RateGood");
    // Then: Nothing is saved.
    expect(mocks.saveStudyOperation).not.toHaveBeenCalled();
  });
});
