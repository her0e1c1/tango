import { calculateFsrsState } from "@/entities/card";
import { describe, expect, it, vi } from "vitest";
import { buildStudyCardOrder } from "./buildStudyCardOrder";

const mocks = vi.hoisted(() => ({ shuffle: vi.fn() }));
const cardProgress = (id: string) => ({ id, fsrs: null });
describe("buildStudyCardOrder [PLAYWRIGHT-STUDY-SESSION-START-04 PLAYWRIGHT-STUDY-SESSION-START-06]", () => {
  const cards = [cardProgress("a"), cardProgress("b"), cardProgress("c"), cardProgress("d")];

  it("returns the source card order when shuffle and maximum are disabled", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `buildStudyCardOrder` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(buildStudyCardOrder(cards, { shuffled: false, maxNumberOfCardsToLearn: 0 })).toEqual(["a", "b", "c", "d"]);
  });

  it("returns no card IDs for an empty selection", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `buildStudyCardOrder` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(buildStudyCardOrder([], { shuffled: false, maxNumberOfCardsToLearn: 0 })).toEqual([]);
  });

  it("limits the number of cards", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Evaluate `buildStudyCardOrder` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(buildStudyCardOrder(cards, { shuffled: false, maxNumberOfCardsToLearn: 2 })).toEqual(["a", "b"]);
  });

  it("preserves source order before applying the maximum", () => {
    // Given: Prepare `unorderedCards` and any shared test state below.
    const unorderedCards = [cardProgress("seen"), cardProgress("new"), cardProgress("middle")];

    // When: Evaluate `buildStudyCardOrder` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(buildStudyCardOrder(unorderedCards, { shuffled: false, maxNumberOfCardsToLearn: 2 })).toEqual([
      "seen",
      "new",
    ]);
  });

  it("returns every selected card exactly once when shuffled", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `buildStudyCardOrder` with the prepared inputs.
    const result = buildStudyCardOrder(cards, { shuffled: true, maxNumberOfCardsToLearn: 0 });

    // Then: Verify the expected result in the assertions below.
    expect(result).toHaveLength(cards.length);
    expect(new Set(result)).toEqual(new Set(["a", "b", "c", "d"]));
  });

  it("limits a shuffled order to distinct selected cards", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `buildStudyCardOrder` with the prepared inputs.
    const result = buildStudyCardOrder(cards, { shuffled: true, maxNumberOfCardsToLearn: 2 });

    // Then: Verify the expected result in the assertions below.
    expect(result).toHaveLength(2);
    expect(new Set(result).size).toBe(2);
    expect(result.every((id) => cards.some((card) => card.id === id))).toBe(true);
  });

  it("shuffles every selected card before applying the maximum", () => {
    // Given: The shuffled order is the reverse of the source order.
    mocks.shuffle.mockImplementationOnce((ids: string[]) => ids.toReversed());

    // When: Two of the four cards are chosen with shuffle on and review intervals off.
    const result = buildStudyCardOrder(cards, { shuffled: true, maxNumberOfCardsToLearn: 2 });

    // Then: The session takes cards that the source order would have cut off.
    expect(result).toEqual(["d", "c"]);
  });
});

describe("due ordering [PLAYWRIGHT-STUDY-SESSION-START-06]", () => {
  const now = Date.parse("2026-09-21T00:00:00Z");
  const card = { id: "card", fsrs: null };
  const saved = calculateFsrsState(null, "good", now - 600_000);
  it.each([false, true])("limits the oldest due cards before shuffling=%s", (shuffled) => {
    // Given: Prepare `cards` and any shared test state below.
    const cards = [
      { ...card, id: "z-new" },
      { ...card, id: "equal", fsrs: { ...saved, dueAt: now } },
      { ...card, id: "oldest", fsrs: { ...saved, dueAt: now - 2 } },
      { ...card, id: "tie", fsrs: { ...saved, dueAt: now - 2 } },
      { ...card, id: "future", fsrs: { ...saved, dueAt: now + 1 } },
      { ...card, id: "a-new" },
    ];
    // When: Evaluate `buildStudyCardOrder` as part of the following checks.
    // Then: Verify the expected result in the assertions below.
    expect(
      new Set(buildStudyCardOrder(cards, { useCardInterval: true, shuffled, maxNumberOfCardsToLearn: 2 }, now))
    ).toEqual(new Set(["oldest", "tie"]));
    expect(
      buildStudyCardOrder(cards, { useCardInterval: true, shuffled: false, maxNumberOfCardsToLearn: 0 }, now)
    ).toEqual(["oldest", "tie", "equal", "z-new", "a-new"]);
    expect(
      buildStudyCardOrder(cards, { useCardInterval: true, shuffled: false, maxNumberOfCardsToLearn: 4 }, now)
    ).toEqual(["oldest", "tie", "equal", "z-new"]);
    expect(
      new Set(buildStudyCardOrder(cards, { useCardInterval: true, shuffled, maxNumberOfCardsToLearn: 4 }, now))
    ).toEqual(new Set(["oldest", "tie", "equal", "z-new"]));
    expect(
      buildStudyCardOrder(cards, { useCardInterval: false, shuffled: false, maxNumberOfCardsToLearn: 0 }, now)
    ).toEqual(cards.map(({ id }) => id));
  });
});

vi.mock("@/shared/firebase", () => ({ db: {} }));
vi.mock("lodash/shuffle", async (importOriginal) => {
  const { default: shuffle } = await importOriginal<{ default: typeof import("lodash/shuffle") }>();
  mocks.shuffle.mockImplementation(shuffle);
  return { default: mocks.shuffle };
});
