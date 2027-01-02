import { actAsync } from "@/test/act";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDeck, getDecks } from "@/entities/deck";
import { createCard, getCards } from "@/entities/card";
import { showToast } from "@/shared/ui/toast";
import { replaceRemoteDecks, replaceRemoteCards } from "@/test/utils/entityFixtures";
import { createDeck as createDeckFixture, createCard as createCardFixture } from "@/test/factories";
import { useDeckImportPageModel } from "./useDeckImportPageModel";
import { deckImportStore } from "./store";
import { selectDeckImportFile } from "./actions/selectDeckImportFile";
import { importDeckPreview } from "./actions/importDeckPreview";
import { selectDeckImportExample } from "./actions/selectDeckImportExample";

const controls = vi.hoisted(() => ({ uid: "anonymous-uid", navigate: vi.fn() }));
vi.mock("@/shared/firebase", () => ({ db: {}, auth: {} }));
vi.mock("@/entities/auth", () => ({
  authSessionStore: { subscribe: () => () => undefined },
  getAuthUid: () => controls.uid,
  useAuthSession: () => ({ status: "authenticated", uid: controls.uid, isAnonymous: true, displayName: null }),
}));
vi.mock("react-router-dom", () => ({ useNavigate: () => controls.navigate }));
vi.mock("@/shared/ui/toast", () => ({ showToast: vi.fn() }));
vi.mock("@/entities/deck", async (original) => ({
  ...(await original<typeof import("@/entities/deck")>()),
  createDeck: vi.fn(),
}));
vi.mock("@/entities/card", async (original) => ({
  ...(await original<typeof import("@/entities/card")>()),
  createCard: vi.fn(),
}));

const settings = { name: "Imported deck", category: "" };
const csv = (name = "deck.csv") => new File(["front,back,tag,key"], name, { type: "text/csv" });

describe("Deck import operations [PLAYWRIGHT-IMPORT-02 PLAYWRIGHT-DECK-IMPORT-01 PLAYWRIGHT-IMPORT-03 PLAYWRIGHT-IMPORT-11 PLAYWRIGHT-DECK-IMPORT-13 DECK-IMPORT-03 DECK-IMPORT-04 DECK-IMPORT-05 PLAYWRIGHT-IMPORT-08 PLAYWRIGHT-IMPORT-10 PLAYWRIGHT-DECK-IMPORT-04 PLAYWRIGHT-DECK-IMPORT-05 PLAYWRIGHT-DECK-IMPORT-17 PLAYWRIGHT-IMPORT-08 PLAYWRIGHT-DECK-IMPORT-04 PLAYWRIGHT-DECK-IMPORT-18 PLAYWRIGHT-DECK-IMPORT-20 PLAYWRIGHT-DECK-IMPORT-28]", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    vi.clearAllMocks();
    replaceRemoteDecks([]);
    replaceRemoteCards([]);
    vi.mocked(createDeck)
      .mockReset()
      .mockImplementation(async (uid, input) => {
        await Promise.resolve();
        replaceRemoteDecks([
          ...getDecks().filter((deck) => deck.id !== input.id),
          createDeckFixture({ id: input.id, name: input.name, uid }),
        ]);
      });
    vi.mocked(createCard)
      .mockReset()
      .mockImplementation(async (uid, card) => {
        await Promise.resolve();
        replaceRemoteCards([
          ...getCards().filter((item) => item.id !== card.id),
          createCardFixture({
            id: card.id,
            deckId: card.deckId,
            uid,
            frontText: card.frontText,
            backText: card.backText,
            tags: card.tags,
            uniqueKey: card.uniqueKey,
          }),
        ]);
      });
    deckImportStore.setState(deckImportStore.getInitialState(), true);
    controls.uid = "anonymous-uid";
  });

  it.each(["anonymous-uid", "linked-uid"])(
    "previews and imports using the same persistence boundary for %s",
    async (uid) => {
      // Given: Use this case's inputs and any shared test setup.
      controls.uid = uid;
      const { result } = renderHook(useDeckImportPageModel);
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        await selectDeckImportFile(csv());
      });
      // Then: Verify the expected result in the assertions below.
      expect(result.current.view.preview?.analysis.rows).toHaveLength(1);
      expect(createDeck).not.toHaveBeenCalled();
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        await Promise.resolve(result.current.importPreview());
      });
      // Then: Verify the expected result in the assertions below.
      await waitFor(() => expect(controls.navigate).toHaveBeenCalled());
      expect(createDeck).toHaveBeenCalledWith(uid, expect.objectContaining({ name: "deck", category: "" }));
      expect(createCard).toHaveBeenCalledWith(uid, expect.objectContaining({ frontText: "front" }));
    }
  );

  it("saves same-name selections as distinct Decks after their snapshots arrive", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `renderHook` with the prepared inputs.
    const { result } = renderHook(useDeckImportPageModel);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      // Given: Use the current iteration or branch inputs from the enclosing case.
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => selectDeckImportFile(csv("same.csv")));
      await actAsync(async () => result.current.importPreview());
      // Then: Verify the expected result in the assertions below.
      await waitFor(() => expect(result.current.view.preview).toBeUndefined());
      const destination = vi.mocked(createDeck).mock.calls[attempt]![1];
      expect(controls.navigate).toHaveBeenCalledTimes(attempt + 1);
      expect(controls.navigate).toHaveBeenLastCalledWith(`/deck/${destination.id}`, { replace: true });
    }

    // When: Exercise `getDecks` with the prepared inputs.
    const decks = getDecks();
    const cards = getCards();
    // Then: Verify the expected result in the assertions below.
    expect(decks).toHaveLength(2);
    expect(new Set(decks.map((deck) => deck.id)).size).toBe(2);
    expect(decks.every((deck) => deck.name === "same")).toBe(true);
    expect(cards).toHaveLength(2);
    expect(new Set(cards.map((card) => card.id)).size).toBe(2);
    for (const deck of decks) {
      // Given: Use the current iteration or branch inputs from the enclosing case.
      // Then: Verify the expected result in the assertions below.
      expect(cards.filter((card) => card.deckId === deck.id)).toEqual([
        expect.objectContaining({ frontText: "front", backText: "back" }),
      ]);
    }
  });

  it.each(["deck first", "cards first"])(
    "waits for the destination and every created Card before completing once (%s)",
    async (arrivalOrder) => {
      // Given: Use this case's inputs and any shared test setup.
      vi.mocked(createDeck).mockResolvedValue(undefined);
      vi.mocked(createCard).mockResolvedValue(undefined);
      const { result, rerender } = renderHook(useDeckImportPageModel);
      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(() => selectDeckImportFile(new File(["front,back,tag,key\nsecond,answer,tag,other"], "deck.csv")));
      await actAsync(async () => result.current.importPreview());
      const destination = vi.mocked(createDeck).mock.calls[0]![1];
      const deck = createDeckFixture({ id: destination.id, name: destination.name, uid: controls.uid });
      const cards = vi.mocked(createCard).mock.calls.map(([uid, card]) => createCardFixture({ ...card, uid }));
      // Then: Verify the expected result in the assertions below.
      expect(cards).toHaveLength(2);

      // When: Exercise `act` with the prepared inputs.
      act(() => {
        if (arrivalOrder === "deck first") {
          replaceRemoteDecks([deck]);
          replaceRemoteCards(cards.slice(0, 1));
        } else {
          replaceRemoteCards(cards);
        }
      });
      // Then: Verify the expected result in the assertions below.
      expect(result.current.view.pending).toBe(true);
      expect(result.current.view.preview?.analysis.rows).toHaveLength(2);
      expect(showToast).not.toHaveBeenCalled();
      expect(controls.navigate).not.toHaveBeenCalled();

      // When: Exercise `actAsync` with the prepared inputs.
      await actAsync(async () => {
        replaceRemoteDecks([deck]);
        replaceRemoteCards(cards);
      });
      // Then: Verify the expected result in the assertions below.
      expect(result.current.view.pending).toBe(false);
      expect(result.current.view.preview).toBeUndefined();
      expect(showToast).toHaveBeenCalledExactlyOnceWith({
        messageKey: "deckImport.toast.imported",
        messageParams: { count: 2 },
        tone: "success",
      });
      expect(controls.navigate).toHaveBeenCalledExactlyOnceWith(`/deck/${destination.id}`, { replace: true });

      // When: Exercise `act` with the prepared inputs.
      act(() => {
        replaceRemoteDecks([deck]);
        replaceRemoteCards(cards);
      });
      rerender();
      // Then: Verify the expected result in the assertions below.
      expect(showToast).toHaveBeenCalledOnce();
      expect(controls.navigate).toHaveBeenCalledOnce();
    }
  );

  it("does not save invalid CSV rows", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `selectDeckImportFile` with the prepared inputs.
    await selectDeckImportFile(new File(["front,back"], "invalid.csv"));
    // Then: Verify the expected result in the assertions below.
    expect(await importDeckPreview(settings)).toBe(false);
    expect(createDeck).not.toHaveBeenCalled();
  });

  it("reuses selected identities when a local save fails", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `selectDeckImportFile` with the prepared inputs.
    await selectDeckImportFile(csv());
    vi.mocked(createCard).mockRejectedValueOnce(new Error("local save failed"));
    // Then: Verify the expected result in the assertions below.
    expect(await importDeckPreview(settings)).toBe(false);
    const firstDeck = vi.mocked(createDeck).mock.calls[0]?.slice(0, 2);
    const firstCards = vi.mocked(createCard).mock.calls[0]?.slice(0, 2);
    expect(await importDeckPreview(settings)).toBe(true);
    expect(vi.mocked(createDeck).mock.calls[1]?.slice(0, 2)).toEqual(firstDeck);
    expect(vi.mocked(createCard).mock.calls[1]?.slice(0, 2)).toEqual(firstCards);
  });

  it("keeps submitted settings for a retry after leaving and re-entering the page", async () => {
    // Given: order.csv is previewed with edited settings, and its first Card save fails.
    vi.mocked(createCard).mockRejectedValueOnce(new Error("local save failed"));
    const view = renderHook(useDeckImportPageModel);
    await actAsync(() => selectDeckImportFile(csv("order.csv")));
    expect(view.result.current.form.getValues()).toEqual({ name: "order", category: "" });
    act(() => {
      view.result.current.form.setValue("name", "Orders");
      view.result.current.form.setValue("category", "python");
    });
    // When: the import fails and the page is left and re-entered.
    await actAsync(() => view.result.current.importPreview());
    await waitFor(() => expect(view.result.current.view.pending).toBe(false));
    view.unmount();
    const { result } = renderHook(useDeckImportPageModel);
    // Then: the re-entered form shows the submitted settings.
    expect(result.current.form.getValues()).toEqual({ name: "Orders", category: "python" });
    // When: the import is retried.
    await actAsync(() => result.current.importPreview());
    // Then: both attempts save the same Deck with the submitted settings, and only the success opens it.
    await waitFor(() => expect(controls.navigate).toHaveBeenCalledOnce());
    const [failed, retried] = vi.mocked(createDeck).mock.calls.map(([, deck]) => deck);
    expect(retried).toEqual(failed);
    expect(retried).toMatchObject({ name: "Orders", category: "python" });
    expect(controls.navigate).toHaveBeenCalledWith(`/deck/${retried!.id}`, { replace: true });
    expect(getDecks()).toEqual([expect.objectContaining({ id: retried!.id, name: "Orders" })]);
  });

  it("keeps edited settings when the page is left before importing", async () => {
    // Given: order.csv is previewed and its suggested settings are edited.
    const view = renderHook(useDeckImportPageModel);
    await actAsync(() => selectDeckImportFile(csv("order.csv")));
    act(() => {
      view.result.current.form.setValue("name", "Orders");
      view.result.current.form.setValue("category", "python");
    });
    // When: the page is left and re-entered without importing.
    view.unmount();
    const { result } = renderHook(useDeckImportPageModel);
    // Then: the edited settings are shown, and nothing is saved.
    expect(result.current.form.getValues()).toEqual({ name: "Orders", category: "python" });
    expect(createDeck).not.toHaveBeenCalled();
    // When: another file is selected.
    await actAsync(() => selectDeckImportFile(csv("other.csv")));
    // Then: the form starts from that file's suggested settings.
    expect(result.current.form.getValues()).toEqual({ name: "other", category: "" });
  });

  it("does not import a selection prepared by another account", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `selectDeckImportFile` with the prepared inputs.
    await selectDeckImportFile(csv());
    controls.uid = "another-uid";
    // Then: Verify the expected result in the assertions below.
    expect(await importDeckPreview(settings)).toBe(false);
    expect(createDeck).not.toHaveBeenCalled();
  });

  it("keeps a pending import locked across unmount and reentry", async () => {
    // Given: Prepare `finish`, `view` and any shared test state below.
    let finish: () => void = () => undefined;
    vi.mocked(createCard).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    const view = renderHook(useDeckImportPageModel);
    await actAsync(async () => {
      await selectDeckImportFile(csv());
    });
    // When: Exercise `act` with the prepared inputs.
    await actAsync(() => view.result.current.importPreview());
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(createCard).toHaveBeenCalledOnce());
    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();
    const { result } = renderHook(useDeckImportPageModel);
    // Then: Verify the expected result in the assertions below.
    expect(result.current.view.pending).toBe(true);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      await Promise.resolve(result.current.importPreview());
    });
    // Then: Verify the expected result in the assertions below.
    expect(createCard).toHaveBeenCalledOnce();
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => finish());
    // Then: Verify the expected result in the assertions below.
    expect(result.current.view.pending).toBe(true);
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => {
      const card = vi.mocked(createCard).mock.calls[0]?.[1];
      if (card) {
        replaceRemoteCards([createCardFixture({ ...card, deletedAt: null, uid: controls.uid })]);
      }
    });
    // Then: Verify the expected result in the assertions below.
    expect(controls.navigate).not.toHaveBeenCalled();
    expect(result.current.view.pending).toBe(false);
    expect(result.current.view.preview).toBeUndefined();
    expect(showToast).toHaveBeenCalledExactlyOnceWith({
      messageKey: "deckImport.toast.imported",
      messageParams: { count: 1 },
      tone: "success",
    });
  });

  it("announces an import that completes after leaving and stays silent when the page is opened later", async () => {
    // Given: The Page is left while the saved Card has not reached the store.
    vi.mocked(createCard).mockResolvedValueOnce(undefined);
    const view = renderHook(useDeckImportPageModel);
    await actAsync(() => selectDeckImportFile(csv()));
    await actAsync(() => view.result.current.importPreview());
    view.unmount();
    expect(showToast).not.toHaveBeenCalled();
    // When: The Card arrives while no import Page is open.
    const card = vi.mocked(createCard).mock.calls[0]![1];
    await actAsync(async () => replaceRemoteCards([createCardFixture({ ...card, uid: controls.uid })]));
    // Then: The success is announced at once, without opening the new Deck.
    expect(showToast).toHaveBeenCalledExactlyOnceWith({
      messageKey: "deckImport.toast.imported",
      messageParams: { count: 1 },
      tone: "success",
    });
    expect(controls.navigate).not.toHaveBeenCalled();
    // When: The import Page is opened again.
    const { result } = renderHook(useDeckImportPageModel);
    // Then: It is ready for a new selection and does not repeat the announcement.
    expect(result.current.view.pending).toBe(false);
    expect(result.current.view.preview).toBeUndefined();
    expect(showToast).toHaveBeenCalledOnce();
  });

  it("stops waiting for a saved import when the account changes", async () => {
    // Given: The writes have settled, but the saved Card has not reached the store.
    vi.mocked(createCard).mockResolvedValueOnce(undefined);
    const { result } = renderHook(useDeckImportPageModel);
    await actAsync(() => selectDeckImportFile(csv()));
    await actAsync(() => result.current.importPreview());
    expect(result.current.view.pending).toBe(true);
    // When: Another account replaces the stored Decks.
    controls.uid = "another-uid";
    await actAsync(async () => replaceRemoteDecks([]));
    // Then: The selection is released without reporting the other account's import.
    expect(result.current.view.pending).toBe(false);
    expect(result.current.view.preview).toBeUndefined();
    expect(showToast).not.toHaveBeenCalled();
    expect(controls.navigate).not.toHaveBeenCalled();
  });

  it("previews the built-in CSV example without writing it", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `selectDeckImportExample` with the prepared inputs.
    await selectDeckImportExample("basic", "en");
    // Then: Verify the expected result in the assertions below.
    expect(deckImportStore.getState().source.kind).toBe("selected");
    expect(createDeck).not.toHaveBeenCalled();
  });
});
