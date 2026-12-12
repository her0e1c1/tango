import fc from "fast-check";
import * as Papa from "papaparse";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

import { parseCsv } from "@/pages/deck-import/lib/cardCsv";

describe("PLAYWRIGHT-IMPORT-02 card CSV import properties", () => {
  it("imports any valid Cards written as standard CSV unchanged", async () => {
    // Given: Valid Cards whose values the import keeps as written: non-blank sides that may contain
    // commas, quotes, and line breaks, trimmed comma-free unique tags, and trimmed unique keys.
    // Plain graphemes alone almost never produce CSV syntax characters, so mix them in explicitly.
    const text = fc.string({
      unit: fc.oneof(
        { arbitrary: fc.constantFrom(",", '"', " ", "\r", "\n"), weight: 1 },
        { arbitrary: fc.string({ unit: "grapheme", minLength: 1, maxLength: 1 }), weight: 3 }
      ),
    });
    const nonBlank = text.filter((value) => value.trim().length > 0);
    const trimmedNonBlank = text.map((value) => value.trim()).filter((value) => value.length > 0);
    const validCard = fc.record({
      frontText: nonBlank,
      backText: nonBlank,
      tags: fc.uniqueArray(
        trimmedNonBlank.filter((tag) => !tag.includes(",")),
        { maxLength: 5 }
      ),
      uniqueKey: trimmedNonBlank,
    });
    const validCards = fc.uniqueArray(validCard, {
      selector: ({ uniqueKey }) => uniqueKey,
      minLength: 1,
      maxLength: 20,
    });

    await fc.assert(
      fc.asyncProperty(validCards, async (cards) => {
        // When: Import the Cards serialized by a standard CSV writer.
        const content = Papa.unparse(
          cards.map(({ frontText, backText, tags, uniqueKey }) => [frontText, backText, tags.join(","), uniqueKey])
        );
        const analysis = await parseCsv(content);

        // Then: Every Card is imported unchanged in file order, with no skipped rows or issues.
        expect(analysis).toEqual({
          rows: cards.map((card, index) => ({ rowNumber: index + 1, card })),
          skippedRows: [],
          issues: [],
          invalidCount: 0,
        });
      })
    );
  });
});
