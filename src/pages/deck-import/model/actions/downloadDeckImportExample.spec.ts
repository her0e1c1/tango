vi.mock("@/shared/firebase", () => ({ auth: {}, db: {} }));
import { describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ download: vi.fn() }));
vi.mock("@/shared/files", () => ({ downloadTextFile: mocks.download }));
import { downloadDeckImportExample } from "./downloadDeckImportExample";
import { parseCsv } from "../../lib/cardCsv";

describe("Example downloads [PLAYWRIGHT-DECK-IMPORT-03]", () => {
  it.each([
    { language: "ja", id: "basic", count: 3, front: "apple", back: "りんご", tags: ["果物"] },
    {
      language: "en",
      id: "basic",
      count: 3,
      front: "apple",
      back: "A round fruit with red, green, or yellow skin",
      tags: ["fruit"],
    },
    { language: "ja", id: "math", count: 2, front: "半径 $r$ の円の面積は？", back: "$\\pi r^2$", tags: ["math"] },
    {
      language: "en",
      id: "math",
      count: 2,
      front: "What is the area of a circle with radius $r$?",
      back: "$\\pi r^2$",
      tags: ["math"],
    },
    {
      language: "en",
      id: "markdown",
      count: 2,
      front: "What makes studying effective?",
      back: "**A little every day**\n\n- Say it out loud\n- Review it the next day",
      tags: ["math"],
    },
    {
      language: "ja",
      id: "markdown",
      count: 2,
      front: "学習のコツは？",
      back: "**毎日少しずつ**\n\n- 声に出す\n- 翌日に復習する",
      tags: ["math"],
    },
    {
      language: "en",
      id: "deck",
      count: 11,
      front: "What is bisect_left?",
      back: "def my_bisect_left(sl, a):",
      tags: ["py", "binarysearch"],
    },
  ] as const)("downloads the $language $id cards in valid CSV", async ({ language, id, count, front, back, tags }) => {
    // Given: Use this case's inputs and any shared test setup.
    mocks.download.mockClear();
    // When: Exercise `downloadDeckImportExample` with the prepared inputs.
    downloadDeckImportExample(id, language);
    const [csv, name, mime] = mocks.download.mock.calls[0] as [string, string, string];
    // Then: Verify the expected result in the assertions below.
    expect(name).toBe(`${id}-sample.csv`);
    expect(mime).toBe("text/csv;charset=utf-8");
    // When: Exercise `parseCsv` with the prepared inputs.
    const analysis = await parseCsv(csv);
    // Then: Verify the expected result in the assertions below.
    expect(analysis.issues).toEqual([]);
    expect(analysis.rows).toHaveLength(count);
    const card = analysis.rows.find((row) => row.card.frontText === front)?.card;
    expect(card?.backText).toContain(back);
    expect(card?.tags).toEqual(tags);
    expect(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(csv)).toBe(language === "ja");
  });
});
