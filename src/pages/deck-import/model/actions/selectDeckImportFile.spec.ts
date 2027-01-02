import { showToast } from "@/shared/ui/toast";
import { generateId } from "@/shared/lib/generateId";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAuthUid } from "@/entities/auth";
import { createCard } from "@/entities/card";
import { createDeck } from "@/entities/deck";
import { parseCsv } from "../../lib/cardCsv";
import { deckImportStore } from "../store";
import { selectDeckImportFile } from "./selectDeckImportFile";
import { importDeckPreview } from "./importDeckPreview";

vi.mock("@/shared/lib/generateId", () => ({ generateId: vi.fn() }));
vi.mock("@/entities/auth", () => ({
  authSessionStore: { subscribe: () => () => undefined },
  getAuthUid: vi.fn(),
}));
vi.mock("../../lib/cardCsv", () => ({ parseCsv: vi.fn() }));
vi.mock("@/shared/ui/toast", () => ({ showToast: vi.fn() }));
vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
vi.mock("@/entities/card", () => ({ createCard: vi.fn() }));
vi.mock("@/entities/deck", () => ({ createDeck: vi.fn() }));

describe("Deck import selection and saving [PLAYWRIGHT-IMPORT-02 PLAYWRIGHT-DECK-IMPORT-01 DECK-IMPORT-03 DECK-IMPORT-04 PLAYWRIGHT-DECK-IMPORT-30]", () => {
  const row = {
    rowNumber: 1,
    card: { frontText: "front", backText: "back", tags: ["tag"], uniqueKey: "key-1" },
  };
  const rows = [row];

  const file = (name: string) => new File(["front,back,tag,key-1"], name, { type: "text/csv" });
  const settings = { name: "Imported deck", category: "" };

  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    deckImportStore.setState(deckImportStore.getInitialState(), true);
    vi.mocked(getAuthUid).mockReturnValue("uid");
    vi.mocked(parseCsv).mockReset().mockResolvedValue({ rows, skippedRows: [], issues: [], invalidCount: 0 });
    vi.mocked(createDeck).mockReset();
    vi.mocked(createCard).mockReset();
    vi.mocked(generateId).mockReset().mockReturnValueOnce("deck").mockReturnValue("card");
  });

  it.each([[0x82, 0xa0], [0xc3], [0xc0, 0xaf], [0xed, 0xa0, 0x80]])(
    "rejects invalid UTF-8 bytes %j before parsing and releases the selection lock",
    async (...bytes) => {
      // Given: Use this case's inputs and any shared test setup.
      await selectDeckImportFile(file("previous.csv"));
      vi.mocked(parseCsv).mockClear();
      const invalid = new File([new Uint8Array([...bytes, 44, 98, 44, 44, 107])], "invalid.csv");
      // When: Replace the previous preview with the invalid UTF-8 file.
      await selectDeckImportFile(invalid);
      // Then: Verify the expected result in the assertions below.
      expect(parseCsv).not.toHaveBeenCalled();
      expect(deckImportStore.getState()).toMatchObject({ status: "idle", source: { kind: "error" } });
      expect(await importDeckPreview(settings)).toBe(false);
      expect(createDeck).not.toHaveBeenCalled();
      expect(createCard).not.toHaveBeenCalled();
      // When: Exercise `selectDeckImportFile` with the prepared inputs.
      await selectDeckImportFile(file("recovered.csv"));
      // Then: Verify the expected result in the assertions below.
      expect(await importDeckPreview(settings)).toBe(true);
    }
  );

  it("passes valid Japanese and literal replacement characters to the CSV parser unchanged", async () => {
    // Given: Prepare `text` and any shared test state below.
    const text = "日本語,回答,タグ,key";
    // When: Exercise `selectDeckImportFile` with the prepared inputs.
    await selectDeckImportFile(new File([text], "valid.csv"));
    // Then: Verify the expected result in the assertions below.
    expect(parseCsv).toHaveBeenCalledWith(text);
  });

  it("drops the byte order mark of a downloaded CSV before its first column is parsed", async () => {
    // Given: A CSV file that starts with a byte order mark, as a downloaded Deck does.
    const text = '"食べる, 飲む",回答,タグ,key';
    // When: Select the file for import.
    await selectDeckImportFile(new File(["\uFEFF", text], "downloaded.csv"));
    // Then: The parser receives the same text as from a file without the mark.
    expect(parseCsv).toHaveBeenCalledExactlyOnceWith(text);
  });

  it("previews a remote CSV before saving its Deck and Cards", async () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `selectDeckImportFile` with the prepared inputs.
    await selectDeckImportFile(file("deck.csv"));
    // Then: Verify the expected result in the assertions below.
    expect(createDeck).not.toHaveBeenCalled();
    expect(createCard).not.toHaveBeenCalled();
    await expect(importDeckPreview(settings)).resolves.toBe(true);

    expect(createDeck).toHaveBeenCalledWith("uid", { id: "deck", ...settings });
    expect(createCard).toHaveBeenCalledWith("uid", { ...row.card, id: "deck-card-1", deckId: "deck" });
  });

  it.each(["success", "failure"])(
    "asks before leaving the browser page only until the save ends in %s",
    async (outcome) => {
      const asksBeforeUnload = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
      // Given: A prepared preview does not guard the browser page, and its Deck save will stay pending.
      await selectDeckImportFile(file("deck.csv"));
      expect(asksBeforeUnload()).toBe(false);
      const pending = Promise.withResolvers<void>();
      vi.mocked(createDeck).mockReturnValueOnce(pending.promise);
      // When: The import is confirmed.
      const result = importDeckPreview(settings);
      // Then: Reloading or closing asks for confirmation.
      expect(asksBeforeUnload()).toBe(true);
      // When: The save ends.
      if (outcome === "failure") pending.reject(new Error("denied"));
      else pending.resolve();
      await expect(result).resolves.toBe(outcome === "success");
      // Then: Reloading or closing no longer asks.
      expect(asksBeforeUnload()).toBe(false);
    }
  );

  it.each(["success", "failure"])("detaches an old account import on %s and permits a new import", async (outcome) => {
    // Given: The current account has a prepared preview whose first Deck save is pending.
    await selectDeckImportFile(file("deck.csv"));
    const pending = Promise.withResolvers<void>();
    vi.mocked(createDeck).mockReturnValueOnce(pending.promise);
    vi.mocked(showToast).mockClear();
    // When: Confirm import, change accounts, and settle the old account's save.
    const result = importDeckPreview(settings);
    vi.mocked(getAuthUid).mockReturnValue("next-user");
    if (outcome === "failure") pending.reject(new Error("denied"));
    else pending.resolve();
    // Then: Old content is discarded and the new account receives no stale success or failure notification.
    await expect(result).resolves.toBe(false);
    expect(showToast).not.toHaveBeenCalled();
    expect(deckImportStore.getState().status).toBe("idle");
    expect(deckImportStore.getState().source).toEqual({ kind: "empty" });
    // When: Select a file belonging to the new account.
    await selectDeckImportFile(file("new-account.csv"));
    // Then: The new account can import its own selected content.
    await expect(importDeckPreview(settings)).resolves.toBe(true);
  });

  it.each(["success", "failure"])(
    "discards a file read that finishes with %s after changing accounts",
    async (outcome) => {
      // Given: Prepare `previous`, `bytes`, `pending` and any shared test state below.
      const previous = file("previous-account.csv");
      const bytes = await previous.arrayBuffer();
      const pending = Promise.withResolvers<ArrayBuffer>();
      Object.defineProperty(previous, "arrayBuffer", { value: () => pending.promise });

      // When: Exercise `selectDeckImportFile` with the prepared inputs.
      const selection = selectDeckImportFile(previous);
      // Then: Verify the expected result in the assertions below.
      expect(deckImportStore.getState().status).toBe("validating");
      vi.mocked(getAuthUid).mockReturnValue("next-user");
      // When: Apply the operation or event under test.
      if (outcome === "failure") pending.reject(new Error("Previous account's file could not be read"));
      else pending.resolve(bytes);
      await selection;

      // Then: Verify the expected result in the assertions below.
      expect(deckImportStore.getState()).toMatchObject({ status: "idle", source: { kind: "empty" } });
      await expect(importDeckPreview(settings)).resolves.toBe(false);
      expect(createDeck).not.toHaveBeenCalled();
      expect(createCard).not.toHaveBeenCalled();

      // When: Exercise `selectDeckImportFile` with the prepared inputs.
      await selectDeckImportFile(file("new-account.csv"));
      // Then: Verify the expected result in the assertions below.
      expect(deckImportStore.getState()).toMatchObject({
        status: "idle",
        source: { kind: "selected", preview: { fileName: "new-account.csv" } },
      });
      await expect(importDeckPreview(settings)).resolves.toBe(true);
      expect(createDeck).toHaveBeenCalledWith("next-user", expect.objectContaining(settings));
      expect(createCard).toHaveBeenCalledWith("next-user", expect.objectContaining({ frontText: "front" }));
    }
  );

  it("imports using the anonymous UID", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.mocked(getAuthUid).mockReturnValue("anonymous-uid");
    vi.mocked(generateId).mockReset().mockReturnValueOnce("local-deck").mockReturnValue("local-card");

    // When: Exercise `selectDeckImportFile` with the prepared inputs.
    await selectDeckImportFile(file("local.csv"));
    // Then: Verify the expected result in the assertions below.
    await expect(importDeckPreview(settings)).resolves.toBe(true);

    expect(createDeck).toHaveBeenCalledWith("anonymous-uid", { id: "local-deck", ...settings });
    expect(createCard).toHaveBeenCalledWith("anonymous-uid", {
      ...row.card,
      id: "local-deck-card-1",
      deckId: "local-deck",
    });
  });

  it("uses the same API for anonymous imports", async () => {
    // Given: Use this case's inputs and any shared test setup.
    vi.mocked(getAuthUid).mockReturnValue("anonymous-uid");
    // When: Exercise `selectDeckImportFile` with the prepared inputs.
    await selectDeckImportFile(file("guest.csv"));
    // Then: Verify the expected result in the assertions below.
    await expect(importDeckPreview(settings)).resolves.toBe(true);

    expect(createDeck).toHaveBeenCalledWith("anonymous-uid", { id: "deck", ...settings });
    expect(createCard).toHaveBeenCalledWith("anonymous-uid", { ...row.card, id: "deck-card-1", deckId: "deck" });
  });
});
