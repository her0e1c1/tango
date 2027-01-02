import "@/test/mockFirestorePersistence";
import { seedCardFsrs } from "@/test/studyStateFixtures";
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { replaceAuthSession } from "@/entities/auth";
import { createCard } from "@/entities/card";
import { createDeck, deleteDeck, getStudyFilter } from "@/entities/deck";
import { updatePreferences } from "@/entities/preference";
import { clearStudySessions } from "@/entities/study-session";
import { createLocalCard, createLocalDeck, createPreferences } from "@/test/factories";

import { useStudySessionStartState } from "./queries/useStudySessionStartState";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

const preferences = createPreferences({
  study: { maxNumberOfCardsToLearn: 12, shuffled: false, useCardInterval: true },
});
const deck = createLocalDeck({
  id: "study-start-deck",
  name: "Japanese vocabulary",
  studyFilter: { selectedTags: ["eligible"], tagAndFilter: false },
});
const filter = getStudyFilter(deck);
const emptyDeck = createLocalDeck({ id: "empty-deck" });
const eligibleCard = createLocalCard({
  id: "eligible-card",
  deckId: deck.id,
  tags: ["eligible"],
  uniqueKey: "eligible-card",
});
const laterCard = createLocalCard({
  id: "later-card",
  deckId: deck.id,
  tags: ["later"],
  uniqueKey: "later-card",
});
const futureCard = createLocalCard({
  id: "future-card",
  deckId: deck.id,
  tags: ["eligible"],
  uniqueKey: "future-card",
});

describe("useStudySessionStartState [PLAYWRIGHT-STUDY-SESSION-START-04] [PLAYWRIGHT-STUDY-SESSION-START-02]", () => {
  beforeEach(async () => {
    // Given: Establish the shared setup used by the following cases.
    replaceAuthSession({
      displayName: null,
      isAnonymous: true,
      status: "authenticated",
      uid: "user-id",
    });
    clearStudySessions();
    updatePreferences(preferences);
    await createDeck("user-id", deck);
    await createDeck("user-id", emptyDeck);
    await createCard("user-id", eligibleCard);
    await createCard("user-id", laterCard);
    await createCard("user-id", futureCard);
    seedCardFsrs(futureCard.id, 253_402_300_799_999);
  });

  afterEach(async () => {
    await deleteDeck("user-id", deck.id);
    await deleteDeck("user-id", emptyDeck.id);
    clearStudySessions();
  });

  it("reports the Study limit, eligible Card count and Tags of the stored Deck", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() => useStudySessionStartState(deck.id, filter));

    // Then: Verify the expected result in the assertions below.
    expect(result.current).toMatchObject({
      maxNumberOfCardsToLearn: 12,
      cardsLength: 1,
      hasHeldCards: true,
      waitingCardCount: 1,
      nextDueAt: 253_402_300_799_999,
      tags: ["eligible", "later"],
    });
  });

  it("counts only Cards matching the Page-composed filter", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(() => useStudySessionStartState(deck.id, { ...filter, selectedTags: ["later"] }));

    // Then: Verify the expected result in the assertions below.
    expect(result.current.cardsLength).toBe(1);
  });

  it("reports a Deck without Cards", () => {
    // Given: The shared setup stores an empty Deck next to the Deck with Cards.
    // When: Read the Study Start state for it.
    const { result } = renderHook(() => useStudySessionStartState(emptyDeck.id, filter));

    // Then: The Deck holds no Card and no review time is pending.
    expect(result.current).toMatchObject({ cardsLength: 0, hasHeldCards: false, nextDueAt: undefined });
  });

  it("reports a tag filter that matches no Card", () => {
    // Given: The shared Deck holds Cards, but none has the selected tag.
    // When: Read the Study Start state with that tag.
    const { result } = renderHook(() => useStudySessionStartState(deck.id, { ...filter, selectedTags: ["missing"] }));

    // Then: The Deck holds Cards, but no review time is pending for the tag.
    expect(result.current).toMatchObject({ cardsLength: 0, hasHeldCards: true, nextDueAt: undefined });
  });

  it("reports the earliest review time when the schedule holds every matching Card", () => {
    // Given: Both Cards with the selected tag are scheduled in the future, the eligible one first.
    seedCardFsrs(eligibleCard.id, 253_402_300_000_000);

    // When: Read the Study Start state with the review schedule respected.
    const { result } = renderHook(() => useStudySessionStartState(deck.id, filter));

    // Then: The Deck holds Cards and the earliest next review time is reported.
    expect(result.current).toMatchObject({ cardsLength: 0, hasHeldCards: true, nextDueAt: 253_402_300_000_000 });
  });
});
