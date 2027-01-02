import * as Papa from "papaparse";
import type { CardRaw } from "@/entities/card";
import sampleCards from "../../../../sample/build/output.json";

export type DeckImportExampleId = "basic" | "math" | "markdown" | "deck";

interface DeckImportExample {
  id: DeckImportExampleId;
  fileName: string;
  cards: CardRaw[];
  csv: string;
}

type TranslatedCards = Record<Exclude<DeckImportExampleId, "deck">, CardRaw[]>;

const englishCards: TranslatedCards = {
  basic: [
    {
      frontText: "apple",
      backText: "A round fruit with red, green, or yellow skin",
      tags: ["fruit"],
      uniqueKey: "apple-001",
    },
    {
      frontText: "orange",
      backText: "A round citrus fruit with thick, bright skin",
      tags: ["fruit"],
      uniqueKey: "orange-001",
    },
    { frontText: "grape", backText: "A small fruit that grows in bunches", tags: ["fruit"], uniqueKey: "grape-001" },
  ],
  math: [
    {
      frontText: "What is the area of a circle with radius $r$?",
      backText: "$\\pi r^2$",
      tags: ["math"],
      uniqueKey: "circle-area",
    },
    {
      frontText: "What is $\\frac{1}{2} + \\frac{1}{4}$?",
      backText: "$\\frac{3}{4}$",
      tags: ["math"],
      uniqueKey: "fraction-sum",
    },
  ],
  markdown: [
    {
      frontText: "How do you emphasize text in Markdown?",
      backText: "Make the **important** words bold.",
      tags: ["md"],
      uniqueKey: "markdown-source",
    },
    {
      frontText: "What makes studying effective?",
      backText: "**A little every day**\n\n- Say it out loud\n- Review it the next day",
      tags: ["math"],
      uniqueKey: "study-tips",
    },
  ],
};

const japaneseCards: TranslatedCards = {
  basic: [
    { frontText: "apple", backText: "りんご", tags: ["果物"], uniqueKey: "apple-001" },
    { frontText: "orange", backText: "オレンジ", tags: ["果物"], uniqueKey: "orange-001" },
    { frontText: "grape", backText: "ぶどう", tags: ["果物"], uniqueKey: "grape-001" },
  ],
  math: [
    { frontText: "半径 $r$ の円の面積は？", backText: "$\\pi r^2$", tags: ["math"], uniqueKey: "circle-area" },
    {
      frontText: "$\\frac{1}{2} + \\frac{1}{4}$ は？",
      backText: "$\\frac{3}{4}$",
      tags: ["math"],
      uniqueKey: "fraction-sum",
    },
  ],
  markdown: [
    {
      frontText: "Markdownで強調するには？",
      backText: "**重要**な語句を強調します。",
      tags: ["md"],
      uniqueKey: "markdown-source",
    },
    {
      frontText: "学習のコツは？",
      backText: "**毎日少しずつ**\n\n- 声に出す\n- 翌日に復習する",
      tags: ["math"],
      uniqueKey: "study-tips",
    },
  ],
};

const createExamples = (translatedCards: TranslatedCards): DeckImportExample[] => {
  const exampleCards: Record<DeckImportExampleId, CardRaw[]> = { ...translatedCards, deck: sampleCards };
  return (Object.keys(exampleCards) as DeckImportExampleId[]).map((id) => {
    const cards = exampleCards[id];
    return {
      id,
      fileName: `${id}-sample.csv`,
      cards,
      csv: Papa.unparse(
        cards.map((card) => [card.frontText, card.backText, card.tags.join(","), card.uniqueKey]),
        { quotes: true }
      ),
    };
  });
};

const englishExamples = createExamples(englishCards);
const japaneseExamples = createExamples(japaneseCards);

export const getLocalizedExamples = (language: string) => (language === "ja" ? japaneseExamples : englishExamples);
