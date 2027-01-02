import { getStudyFilter } from "@/entities/deck";
import { calculateFsrsState } from "@/entities/card";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { replaceAuthSession } from "@/entities/auth";
import { clearStudySessions, getStudySession, maxStudySessionCards } from "@/entities/study-session";
import type { Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import { createCard, createDeck, createPreferences } from "@/test/factories";
import { startStudySession } from "./startStudySession";
import { restoreStudySession } from "@/test/utils/entityFixtures";

const mocks = vi.hoisted(() => ({
  deck: null as Deck | null,
  cards: null as Card[] | null,
  useCardInterval: false,
  maxNumberOfCardsToLearn: 0,
}));

vi.mock("@/entities/deck", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/deck")>()),
  getDecks: () => (mocks.deck === null ? [] : [mocks.deck]),
}));
vi.mock("@/entities/card", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/card")>()),
  getCardsByDeckId: (deckId: string) =>
    (mocks.cards ?? [createCard({ id: "card", deckId: "deck" })]).filter((card) => card.deckId === deckId),
}));
vi.mock("@/entities/preference", () => ({
  getPreferences: () =>
    createPreferences({
      study: {
        shuffled: false,
        maxNumberOfCardsToLearn: mocks.maxNumberOfCardsToLearn,
        useCardInterval: mocks.useCardInterval,
      },
    }),
}));

vi.mock("@/entities/study-session/api/firestore", () => ({
  startStudy: ({
    deckId,
    cardOrderIds,
    uid,
    now = Date.now(),
  }: {
    deckId: string;
    cardOrderIds: string[];
    uid: string;
    now?: number;
  }) => {
    const sessionId = crypto.randomUUID();
    restoreStudySession({
      sessionId,
      deckId,
      cardOrderIds,
      currentIndex: 0,
      lastStudiedAt: now,
      remote: { uid, startedAt: now },
    });
    return sessionId;
  },
}));

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

describe("Study start persistence mode [PLAYWRIGHT-STUDY-SESSION-START-04 PLAYWRIGHT-STUDY-SESSION-START-05 PLAYWRIGHT-STUDY-SESSION-START-09 PLAYWRIGHT-STUDY-SESSION-START-10 PLAYWRIGHT-DECK-LIST-38] [STUDY-SESSION-07] [PERSISTENCE-04]", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    clearStudySessions();
    mocks.cards = null;
    mocks.useCardInterval = false;
    mocks.maxNumberOfCardsToLearn = 0;
    mocks.deck = createDeck({ id: "deck", uid: "uid" });
    replaceAuthSession({ status: "authenticated", uid: "uid", isAnonymous: false, displayName: null });
  });

  it.each([true, false])("uses the same persistence path for anonymous=%s", async (isAnonymous) => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession({ status: "authenticated", uid: "uid", isAnonymous, displayName: null });
    const deck = createDeck({ id: "deck", uid: "uid" });
    mocks.deck = deck;
    // Then: Verify the expected result in the assertions below.
    expect(await startStudySession(deck.id, getStudyFilter(deck))).toEqual(expect.any(String));
    expect(getStudySession(deck.id)).toMatchObject({ cardOrderIds: ["card"], currentIndex: 0, remote: { uid: "uid" } });
  });
  it("rejects a different account after an identity switch before Start", async () => {
    // Given: Prepare `deck` and any shared test state below.
    const deck = createDeck({ id: "deck", uid: "uid" });
    // When: Exercise `replaceAuthSession` with the prepared inputs.
    replaceAuthSession({ status: "authenticated", uid: "current", isAnonymous: false, displayName: null });
    // Then: Verify the expected result in the assertions below.
    expect(await startStudySession(deck.id, getStudyFilter(deck))).toBeUndefined();
    expect(getStudySession("deck")).toBeUndefined();
  });
  afterEach(() => vi.useRealTimers());
  it.each([
    {
      selectedTags: [],
      useCardInterval: true,
      maximum: 0,
      expected: ["oldest", "tie", "other", "now", "new", "plain"],
    },
    { selectedTags: [], useCardInterval: true, maximum: 2, expected: ["oldest", "tie"] },
    { selectedTags: ["A"], useCardInterval: true, maximum: 0, expected: ["oldest", "tie", "now", "new"] },
    { selectedTags: ["A"], useCardInterval: true, maximum: 3, expected: ["oldest", "tie", "now"] },
    {
      selectedTags: [],
      useCardInterval: false,
      maximum: 0,
      expected: ["new", "now", "later", "oldest", "tie", "other", "plain"],
    },
    { selectedTags: ["A"], useCardInterval: false, maximum: 3, expected: ["new", "now", "later"] },
  ])(
    "starts $expected with tags $selectedTags, schedule $useCardInterval and maximum $maximum [PLAYWRIGHT-STUDY-SESSION-START-06]",
    async ({ selectedTags, useCardInterval, maximum, expected }) => {
      // Given: New, due, equally due, exactly due and future Cards, where only some have the tag A.
      vi.useFakeTimers();
      const now = Date.parse("2026-09-21T00:00:00Z");
      vi.setSystemTime(now);
      const rated = calculateFsrsState(null, "good", now - 600_000);
      const scheduled = (id: string, dueAt: number, tags = ["A"]) =>
        createCard({ id, deckId: "deck", uid: "uid", tags, fsrs: { ...rated, dueAt } });
      mocks.cards = [
        createCard({ id: "new", deckId: "deck", uid: "uid", tags: ["A"] }),
        scheduled("now", now),
        scheduled("later", now + 1),
        scheduled("oldest", now - 2),
        scheduled("tie", now - 2),
        scheduled("other", now - 1, ["B"]),
        createCard({ id: "plain", deckId: "deck", uid: "uid", tags: ["B"] }),
      ];
      mocks.useCardInterval = useCardInterval;
      mocks.maxNumberOfCardsToLearn = maximum;
      // When: Start with that tag selection, review schedule setting and maximum.
      await startStudySession("deck", { selectedTags, tagAndFilter: false });
      // Then: The session holds the eligible Cards, oldest due first when the schedule is respected.
      expect(getStudySession("deck")?.cardOrderIds).toEqual(expected);
    }
  );
  it("refuses more Cards than one session document can hold and keeps the current session [PLAYWRIGHT-STUDY-SESSION-START-50]", async () => {
    // Given: A Deck with one Card more than the limit, no maximum, and a session in progress.
    const order = Array.from({ length: maxStudySessionCards + 1 }, (_, index) => `card-${index}`);
    mocks.cards = order.map((id) => createCard({ id, deckId: "deck", uid: "uid" }));
    const deck = createDeck({ id: "deck", uid: "uid" });
    restoreStudySession({
      sessionId: "current",
      deckId: deck.id,
      cardOrderIds: ["card-0", "card-1"],
      currentIndex: 1,
      lastStudiedAt: 1,
      remote: { uid: "uid", startedAt: 1 },
    });
    const current = getStudySession(deck.id);
    // When: Start without lowering the number of Cards.
    const refused = await startStudySession(deck.id, getStudyFilter(deck));
    // Then: No session replaces the current one.
    expect(refused).toBeUndefined();
    expect(getStudySession(deck.id)).toBe(current);
    // When: Start again after the Deck has exactly as many Cards as the limit.
    mocks.cards.pop();
    const started = await startStudySession(deck.id, getStudyFilter(deck));
    // Then: The new session holds every Card.
    expect(started).toEqual(expect.any(String));
    expect(getStudySession(deck.id)?.cardOrderIds).toEqual(order.slice(0, -1));
  });
  it("reselects at click time and refuses an empty selection [PLAYWRIGHT-STUDY-SESSION-START-02 PLAYWRIGHT-STUDY-SESSION-START-15]", async () => {
    // Given: Prepare `now` and any shared test state below.
    vi.useFakeTimers();
    const now = Date.parse("2026-09-21T00:00:00Z");
    vi.setSystemTime(now);
    mocks.useCardInterval = true;
    // When: Exercise `calculateFsrsState` with the prepared inputs.
    mocks.cards = [
      createCard({
        id: "future",
        deckId: "deck",
        uid: "uid",
        fsrs: { ...calculateFsrsState(null, "good", now), dueAt: now + 1000 },
      }),
    ];
    const deck = createDeck({ id: "deck", uid: "uid" });
    // Then: Verify the expected result in the assertions below.
    expect(await startStudySession(deck.id, getStudyFilter(deck))).toBeUndefined();
    expect(getStudySession(deck.id)).toBeUndefined();
    vi.setSystemTime(now + 1000);
    expect(await startStudySession(deck.id, getStudyFilter(deck))).toEqual(expect.any(String));
    expect(getStudySession(deck.id)?.cardOrderIds).toEqual(["future"]);
  });
});
