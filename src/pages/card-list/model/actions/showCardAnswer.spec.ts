import { beforeEach, describe, expect, it, vi } from "vitest";
import { createCard, createDeck } from "@/test/factories";
import { replaceRemoteCards, replaceRemoteDecks } from "@/test/utils/entityFixtures";
import { cardListStore } from "../store";
import { showCardAnswer } from "./showCardAnswer";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

const first = createCard({ id: "first", deckId: "deck", uid: "owner" });

describe("Opening an answer [PLAYWRIGHT-CARD-LIST-35 PLAYWRIGHT-CARD-LIST-62]", () => {
  beforeEach(() => {
    // Given: One Card is stored and no answer is open.
    replaceRemoteDecks([createDeck({ id: "deck", uid: "owner" })]);
    replaceRemoteCards([first]);
    cardListStore.setState(cardListStore.getInitialState(), true);
  });

  it("changes nothing when the chosen Card is gone", () => {
    // When: A Card that was just removed is opened from the list.
    showCardAnswer("removed");
    // Then: No answer opens.
    expect(cardListStore.getState().shownCard).toBeUndefined();
    // When: The stored Card is opened, and then a removed Card is chosen from it.
    showCardAnswer("first");
    showCardAnswer("removed");
    // Then: The stored Card stays open.
    expect(cardListStore.getState().shownCard).toBe(first);
  });
});
