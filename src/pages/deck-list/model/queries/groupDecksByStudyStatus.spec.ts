import { describe, expect, it } from "vitest";
import type { StudySession } from "@/entities/study-session";
import { createDeck } from "@/test/factories";
import { groupDecksByStudyStatus } from "./groupDecksByStudyStatus";

const session: StudySession = {
  sessionId: "session-1",
  deckId: "deck-1",
  cardOrderIds: ["card-1", "card-2", "card-3"],
  currentIndex: 1,
  lastStudiedAt: 0,
  remote: { uid: "uid", startedAt: 0 },
};

describe("groupDecksByStudyStatus [STUDY-SESSION-06]", () => {
  it("groups decks by whether they have a study session", () => {
    // Given: Prepare `decks`, `sessions` and any shared test state below.
    const decks = [
      createDeck({ id: "not-studying-z", name: "Zulu" }),
      createDeck({ id: "studying-old", name: "Bravo" }),
      createDeck({ id: "not-studying-a", name: "Alpha" }),
      createDeck({ id: "studying-new", name: "Charlie" }),
    ];
    const sessions = {
      "studying-old": { ...session, deckId: "studying-old", lastStudiedAt: 100 },
      "studying-new": { ...session, deckId: "studying-new", lastStudiedAt: 200 },
    };

    // When: Exercise `groupDecksByStudyStatus` with the prepared inputs.
    const groups = groupDecksByStudyStatus(decks, sessions);

    // Then: Verify the expected result in the assertions below.
    expect(groups.active.map(({ deck }) => deck.id)).toEqual(["studying-old", "studying-new"]);
    expect(groups.inactive.map((deck) => deck.id)).toEqual(["not-studying-z", "not-studying-a"]);
  });

  it.each(["constructor", "toString", "__proto__"])("lists Deck %s as active only with its own session", (id) => {
    // Given: A Deck whose ID is also an inherited object property, and another Deck that is being studied.
    const decks = [createDeck({ id }), createDeck({ id: "deck-1" })];
    const own = { ...session, sessionId: "own", deckId: id };

    // When: Group the Decks without and with a session of the first Deck.
    const without = groupDecksByStudyStatus(decks, { "deck-1": session });
    const withOwn = groupDecksByStudyStatus(
      decks,
      Object.fromEntries([session, own].map((item) => [item.deckId, item]))
    );

    // Then: The first Deck is active only with its own session, and the other Deck keeps its session.
    expect(without.inactive.map((deck) => deck.id)).toEqual([id]);
    expect(without.active.map((item) => item.session)).toEqual([session]);
    expect(withOwn.inactive).toEqual([]);
    expect(withOwn.active.map((item) => item.session)).toEqual([own, session]);
  });
});
