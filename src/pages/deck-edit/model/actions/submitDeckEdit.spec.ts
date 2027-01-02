import { beforeEach, describe, expect, it, vi } from "vitest";

import { replaceAuthSession } from "@/entities/auth";
import { editDeck } from "@/entities/deck";
import { showToast } from "@/shared/ui/toast";
import { createDeck } from "@/test/factories";
import { replaceRemoteDecks } from "@/test/utils/entityFixtures";

import { submitDeckEdit } from "./submitDeckEdit";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/shared/ui/toast", () => ({ showToast: vi.fn() }));
vi.mock("@/entities/deck", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/deck")>()),
  editDeck: vi.fn(),
}));

const owner = { status: "authenticated", uid: "owner", isAnonymous: false, displayName: null } as const;
const deck = createDeck({ uid: owner.uid, name: "Old name" });

describe("PLAYWRIGHT-ACCOUNT-31 Deck save that ends while sign-out hides the account", () => {
  beforeEach(() => {
    vi.mocked(showToast).mockClear();
    replaceRemoteDecks([deck]);
    replaceAuthSession(owner);
  });

  it.each([
    { result: "success", next: owner, message: "deckForm.toast.updated" },
    { result: "failure", next: owner, message: "toast.saveFailure" },
    { result: "success", next: { ...owner, uid: "other" }, message: undefined },
    { result: "failure", next: { ...owner, uid: "other" }, message: undefined },
  ])("announces a $result only to its owner (next account: $next.uid)", async ({ result, next, message }) => {
    // Given: A Deck save is pending when sign-out starts its check.
    const write = Promise.withResolvers<void>();
    vi.mocked(editDeck).mockReturnValueOnce(write.promise);
    const saved = submitDeckEdit(deck, { name: "New name", category: deck.category });
    replaceAuthSession({ status: "initializing" });

    // When: The save ends before the next account is shown.
    if (result === "success") write.resolve();
    else write.reject(new Error("Save refused"));
    // A new task runs only after every step that the ended save has started.
    await new Promise((resolve) => setTimeout(resolve));
    expect(showToast).not.toHaveBeenCalled();
    replaceAuthSession(next);
    await saved;

    // Then: The result is announced once the same owner is back, and never to another account.
    expect(vi.mocked(showToast).mock.calls.map(([toast]) => toast.messageKey)).toEqual(message ? [message] : []);
  });
});

describe("PLAYWRIGHT-DECK-EDIT-53 Deck save after the Deck left the loaded data", () => {
  it("explains that the changes cannot be saved", async () => {
    // Given: The edited Deck is no longer among the loaded Decks.
    vi.mocked(showToast).mockClear();
    vi.mocked(editDeck).mockClear();
    replaceAuthSession(owner);
    replaceRemoteDecks([createDeck({ id: "other-deck", uid: owner.uid })]);

    // When: A changed name is saved.
    const saved = await submitDeckEdit(deck, { name: "New name", category: deck.category });

    // Then: The message names the reason, and nothing is written.
    expect(saved).toBe(false);
    expect(showToast).toHaveBeenCalledExactlyOnceWith({ messageKey: "deckForm.toast.unavailable", tone: "error" });
    expect(editDeck).not.toHaveBeenCalled();
  });
});
