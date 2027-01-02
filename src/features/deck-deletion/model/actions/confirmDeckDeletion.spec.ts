import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteDeck, mustFindDeckById } from "@/entities/deck";
import { abandonStudySession } from "@/entities/study-session";
import { showToast } from "@/shared/ui/toast";
import { createDeck } from "@/test/factories";
import { confirmDeckDeletion } from "./confirmDeckDeletion";

const auth = vi.hoisted(() => ({ uid: "owner" }));
vi.mock("@/entities/auth", () => ({ getAuthUid: () => auth.uid }));
vi.mock("@/entities/deck", () => ({ deleteDeck: vi.fn(), getDecks: vi.fn(), mustFindDeckById: vi.fn() }));
vi.mock("@/entities/study-session", () => ({ abandonStudySession: vi.fn() }));
vi.mock("@/shared/ui/toast", () => ({ showToast: vi.fn() }));
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

describe("Deck deletion account guards [DECK-MANAGEMENT-02 PLAYWRIGHT-DECK-LIST-43 DECK-MANAGEMENT-04]", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    vi.resetAllMocks();
    auth.uid = "owner";
  });

  it.each(["deck success", "deck failure"])(
    "ignores %s after an account switch and releases the pending interaction",
    async (outcome) => {
      // Given: Prepare `deck`, `pending`, `setTarget` and any shared test state below.
      const deck = createDeck({ id: "deck", uid: "owner" });
      vi.mocked(mustFindDeckById).mockReturnValue(deck);
      const pending = Promise.withResolvers<void>();
      if (outcome.startsWith("deck")) vi.mocked(deleteDeck).mockReturnValue(pending.promise);
      else vi.mocked(abandonStudySession).mockReturnValue(pending.promise);
      const setTarget = vi.fn();
      const setPending = vi.fn();
      const onDeleted = vi.fn();
      // When: Exercise `confirmDeckDeletion` with the prepared inputs.
      // When: Start deletion, switch accounts, and deliver its pending outcome.
      const result = confirmDeckDeletion({
        target: { deck, cardCount: 0 },
        pending: false,
        setTarget,
        setPending,
        onDeleted,
        isMounted: () => true,
      });
      await Promise.resolve();
      auth.uid = "next-user";
      if (outcome.endsWith("failure")) pending.reject(new Error("denied"));
      else pending.resolve();
      await result;
      // Then: Verify the expected result in the assertions below.
      expect(showToast).not.toHaveBeenCalled();
      expect(onDeleted).not.toHaveBeenCalled();
      expect(setTarget).not.toHaveBeenCalled();
      expect(setPending).toHaveBeenLastCalledWith(false);
      expect(abandonStudySession).toHaveBeenCalledTimes(outcome.startsWith("deck") ? 0 : 1);
    }
  );
  it("reports deletion success and releases the interaction before session cleanup settles", async () => {
    // Given: Prepare `deck`, `cleanup`, `setTarget` and any shared test state below.
    const deck = createDeck({ id: "deck", uid: "owner" });
    vi.mocked(mustFindDeckById).mockReturnValue(deck);
    const cleanup = Promise.withResolvers<void>();
    vi.mocked(abandonStudySession).mockReturnValue(cleanup.promise);
    const setTarget = vi.fn();
    const setPending = vi.fn();
    const onDeleted = vi.fn();
    // When: Exercise `confirmDeckDeletion` with the prepared inputs.
    await confirmDeckDeletion({
      target: { deck, cardCount: 0 },
      pending: false,
      setTarget,
      setPending,
      onDeleted,
      isMounted: () => true,
    });
    // Then: Verify the expected result in the assertions below.
    expect(setTarget).toHaveBeenCalledWith(undefined);
    expect(setPending).toHaveBeenLastCalledWith(false);
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ messageKey: "deckDeletion.toast.deleted" }));
    // When: Apply the operation or event under test.
    cleanup.reject(new Error("cleanup denied"));
    await cleanup.promise.catch(() => undefined);
    // Then: Verify the expected result in the assertions below.
    expect(showToast).toHaveBeenLastCalledWith({ messageKey: "deckDeletion.toast.cleanupFailure", tone: "error" });
    expect(showToast).not.toHaveBeenCalledWith(expect.objectContaining({ messageKey: "deckDeletion.toast.failure" }));
    expect(onDeleted).toHaveBeenCalledOnce();
  });
});
