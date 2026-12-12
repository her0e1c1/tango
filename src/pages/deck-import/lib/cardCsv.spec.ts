import fc from "fast-check";
import * as Papa from "papaparse";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));

import { parseCsv } from "./cardCsv";

describe("PLAYWRIGHT-IMPORT-02 PLAYWRIGHT-DECK-IMPORT-01 PLAYWRIGHT-IMPORT-03 PLAYWRIGHT-IMPORT-11 PLAYWRIGHT-DECK-IMPORT-13 PLAYWRIGHT-DECK-IMPORT-09 PLAYWRIGHT-DECK-IMPORT-10 PLAYWRIGHT-DECK-IMPORT-11 card CSV import", () => {
  describe("parseCsv", () => {
    it("parses, normalizes, and validates string content", async () => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Exercise `parseCsv` with the prepared inputs.
      const analysis = await parseCsv('"front","back"," foo,foo, bar "," key "\n,,,');

      // Then: Verify the expected result in the assertions below.
      expect(analysis).toEqual({
        rows: [
          {
            rowNumber: 1,
            card: { frontText: "front", backText: "back", uniqueKey: "key", tags: ["foo", "bar"] },
          },
        ],
        skippedRows: [2],
        issues: [],
        invalidCount: 0,
      });
    });

    it("rejects whitespace-only card sides and trimmed duplicate keys", async () => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Exercise `parseCsv` with the prepared inputs.
      const analysis = await parseCsv('" ","back",""," same "\n"front"," ","","same"');

      // Then: Verify the expected result in the assertions below.
      expect(analysis.invalidCount).toBe(2);
      expect(analysis.rows).toEqual([]);
      expect(analysis.issues).toEqual([
        {
          rowNumber: 1,
          diagnostic: { kind: "card", field: "frontText", reason: "required" },
          context: '[" ","back",""," same "]',
        },
        {
          rowNumber: 2,
          diagnostic: { kind: "card", field: "backText", reason: "required" },
          context: '["front"," ","","same"]',
        },
        {
          rowNumber: 2,
          diagnostic: { kind: "duplicate", uniqueKey: "same" },
          context: '["front"," ","","same"]',
        },
      ]);
    });

    it("rejects a blank Card unique key with CSV row context", async () => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Exercise `parseCsv` with the prepared inputs.
      const analysis = await parseCsv('"front","back",""," "');

      // Then: Verify the expected result in the assertions below.
      expect(analysis).toMatchObject({
        rows: [],
        invalidCount: 1,
        issues: [
          {
            rowNumber: 1,
            diagnostic: { kind: "card", field: "uniqueKey", reason: "required" },
            context: '["front","back",""," "]',
          },
        ],
      });
    });

    it("keeps an empty tag column as an untagged valid Card", async () => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Evaluate `parseCsv` as part of the following checks.
      // Then: Verify the expected result in the assertions below.
      expect(await parseCsv("front,back,,key")).toEqual({
        rows: [{ rowNumber: 1, card: { frontText: "front", backText: "back", tags: [], uniqueKey: "key" } }],
        skippedRows: [],
        issues: [],
        invalidCount: 0,
      });
    });

    it("counts a three-column row as invalid and retains its diagnostic", async () => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Evaluate `parseCsv` as part of the following checks.
      // Then: Verify the expected result in the assertions below.
      expect(await parseCsv("front,back,key")).toEqual({
        rows: [],
        skippedRows: [],
        issues: [{ rowNumber: 1, diagnostic: { kind: "columns", count: 3 }, context: '["front","back","key"]' }],
        invalidCount: 1,
      });
    });

    it("keeps logical record numbers and original column context after multiline fields and blank records", async () => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Exercise `parseCsv` with the prepared inputs.
      const analysis = await parseCsv(
        '"front\ncontinued","back"," foo,foo, bar "," key "\n\n"bad ""front""","back"," key "\n" "," "," foo,foo, bar "," key "'
      );

      // Then: Verify the expected result in the assertions below.
      expect(analysis).toEqual({
        rows: [
          {
            rowNumber: 1,
            card: { frontText: "front\ncontinued", backText: "back", tags: ["foo", "bar"], uniqueKey: "key" },
          },
        ],
        skippedRows: [2],
        issues: [
          {
            rowNumber: 3,
            diagnostic: { kind: "columns", count: 3 },
            context: '["bad \\"front\\"","back"," key "]',
          },
          {
            rowNumber: 4,
            diagnostic: { kind: "card", field: "frontText", reason: "required" },
            context: '[" "," "," foo,foo, bar "," key "]',
          },
          {
            rowNumber: 4,
            diagnostic: { kind: "card", field: "backText", reason: "required" },
            context: '[" "," "," foo,foo, bar "," key "]',
          },
          {
            rowNumber: 4,
            diagnostic: { kind: "duplicate", uniqueKey: "key" },
            context: '[" "," "," foo,foo, bar "," key "]',
          },
        ],
        invalidCount: 2,
      });
    });

    it.each([
      { record: '"unterminated', code: "MissingQuotes", context: '["unterminated"]' },
      { record: '"bad"tail,back,,key', code: "InvalidQuotes", context: '["bad\\"tail,back,,key"]' },
    ])("reports $code from real CSV with logical record context", async ({ record, code, context }) => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Exercise `parseCsv` with the prepared inputs.
      const analysis = await parseCsv(`"front\ncontinued",back,,key\n\n${record}`);

      // Then: Verify the expected result in the assertions below.
      expect(analysis.rows).toEqual([
        {
          rowNumber: 1,
          card: { frontText: "front\ncontinued", backText: "back", tags: [], uniqueKey: "key" },
        },
      ]);
      expect(analysis.skippedRows).toEqual([2]);
      expect(analysis.issues).toEqual(
        expect.arrayContaining([{ rowNumber: 3, diagnostic: { kind: "parser", type: "Quotes", code }, context }])
      );
      expect(analysis.issues.every((issue) => issue.rowNumber === 3 && issue.context === context)).toBe(true);
      expect(analysis.invalidCount).toBe(1);
    });

    it.each([
      { name: "LF after the last record", content: "front,back,,key-1\n", skippedRows: [] },
      { name: "CRLF after the last record", content: "front,back,,key-1\r\n", skippedRows: [] },
      { name: "CR after the last record", content: "front,back,,key-1\r", skippedRows: [] },
      { name: "a blank line after the last record", content: "front,back,,key-1\n\n", skippedRows: [2] },
      { name: "a blank line between records", content: "front,back,,key-1\n\nnext,answer,,key-2\n", skippedRows: [2] },
      {
        name: "a CRLF blank line between records",
        content: "front,back,,key-1\r\n\r\nnext,answer,,key-2\r\n",
        skippedRows: [2],
      },
    ])("PLAYWRIGHT-DECK-IMPORT-23 skips only real blank records: $name", async ({ content, skippedRows }) => {
      // Given: CSV content whose last record may end with a line break.
      // When: Parse the content.
      const analysis = await parseCsv(content);

      // Then: Only real blank lines are skipped and every record is valid.
      expect(analysis.skippedRows).toEqual(skippedRows);
      expect(analysis.issues).toEqual([]);
      expect(analysis.invalidCount).toBe(0);
    });

    it("keeps file-level empty-input diagnostics separate from record diagnostics", async () => {
      // Given: Use this case's inputs and any shared test setup.
      // When: Exercise `parseCsv` with the prepared inputs.
      const analysis = await parseCsv("   ");

      // Then: Verify the expected result in the assertions below.
      expect(analysis.rows).toEqual([]);
      expect(analysis.issues).toEqual(expect.arrayContaining([{ diagnostic: { kind: "empty" } }]));
      for (const issue of analysis.issues) {
        // Given: Use the current iteration or branch inputs from the enclosing case.
        // Then: Verify the expected result in the assertions below.
        expect(issue).not.toHaveProperty("rowNumber");
        expect(issue).not.toHaveProperty("context");
      }
    });

    it("rejects unsupported input at the parser boundary", async () => {
      // @ts-expect-error Verifies the runtime boundary for untyped callers.
      // Given: Use this case's inputs and any shared test setup.
      // When: Evaluate `parseCsv` as part of the following checks.
      // Then: Verify the expected result in the assertions below.
      await expect(parseCsv({ content: "front,back" })).rejects.toThrow("CSV content must be a string");
    });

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
});
