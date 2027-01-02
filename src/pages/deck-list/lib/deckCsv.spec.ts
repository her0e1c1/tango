import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCard, createDeck } from "@/test/factories";

const mocks = vi.hoisted(() => ({ downloadTextFile: vi.fn() }));

vi.mock("@/shared/files", () => ({ downloadTextFile: mocks.downloadTextFile }));

import { downloadDeckCsv } from "./deckCsv";

describe("downloadDeckCsv", () => {
  beforeEach(() => {
    // Given: Establish the shared setup used by the following cases.
    vi.clearAllMocks();
  });

  it("downloads cards as import-compatible CSV", () => {
    // Given: Prepare `deck`, `card` and any shared test state below.
    const deck = createDeck({ name: "Remote deck" });
    const card = createCard({
      frontText: "remote front",
      backText: "remote back",
      tags: ["tag one", "tag two"],
      uniqueKey: "remote-key",
    });

    // When: Exercise `downloadDeckCsv` with the prepared inputs.
    downloadDeckCsv(deck, [card]);

    // Then: Verify the expected result in the assertions below.
    expect(mocks.downloadTextFile).toHaveBeenCalledExactlyOnceWith(
      'remote front,remote back,"tag one,tag two",remote-key',
      "Remote deck.csv",
      "text/plain;charset=utf-8"
    );
  });

  it("[PLAYWRIGHT-DECK-LIST-07] saves the same rows of a large Deck while letting other work run in between", async () => {
    // Given: A Deck with more Cards than are prepared at once, whose answers need quotes, and some other work is waiting.
    const cards = Array.from({ length: 10_001 }, (_, index) =>
      createCard({ frontText: `=${index}`, backText: 'Say "hi"\nagain', tags: [], uniqueKey: `key-${index}` })
    );
    const order: string[] = [];
    mocks.downloadTextFile.mockImplementation(() => order.push("saved"));
    setTimeout(() => order.push("other work"));

    // When: The Deck is downloaded.
    await downloadDeckCsv(createDeck({ name: "Large" }), cards);

    // Then: The other work ran first, and one file holds every row in order, as one pass would write it.
    expect(order).toEqual(["other work", "saved"]);
    expect(mocks.downloadTextFile).toHaveBeenCalledExactlyOnceWith(
      cards.map((_, index) => `"'=${index}","Say ""hi""\nagain",,key-${index}`).join("\r\n"),
      "Large.csv",
      "text/plain;charset=utf-8"
    );
  });

  it("escapes spreadsheet formulae in exported card data", () => {
    // Given: Prepare `deck`, `card` and any shared test state below.
    const deck = createDeck({ name: "Formula deck.csv" });
    const card = createCard({
      frontText: "=1+1",
      backText: "+1+1",
      tags: ["@tag"],
      uniqueKey: "-1+1",
    });

    // When: Exercise `downloadDeckCsv` with the prepared inputs.
    downloadDeckCsv(deck, [card]);

    // Then: Verify the expected result in the assertions below.
    expect(mocks.downloadTextFile).toHaveBeenCalledExactlyOnceWith(
      '"\'=1+1","\'+1+1","\'@tag","\'-1+1"',
      "Formula deck.csv",
      "text/plain;charset=utf-8"
    );
  });

  it("preserves empty card columns", () => {
    // Given: Prepare `deck`, `card` and any shared test state below.
    const deck = createDeck({ name: "Empty" });
    const card = createCard({ frontText: "", backText: "", tags: [], uniqueKey: "" });

    // When: Exercise `downloadDeckCsv` with the prepared inputs.
    downloadDeckCsv(deck, [card]);

    // Then: Verify the expected result in the assertions below.
    expect(mocks.downloadTextFile).toHaveBeenCalledExactlyOnceWith(",,,", "Empty.csv", "text/plain;charset=utf-8");
  });
});
