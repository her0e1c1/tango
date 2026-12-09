import type { CardFilter, Category, Deck, DeckId } from "./types";

const APPLICATION_CATEGORIES: Category[] = ["raw", "math"];

const MAJOR_LANGUAGES: Category[] = [
  "c",
  "cpp",
  "csharp",
  "cs",
  "css",
  "go",
  "golang",
  "html",
  "java",
  "javascript",
  "js",
  "jsx",
  "json",
  "kotlin",
  "markdown",
  "md",
  "php",
  "python",
  "py",
  "ruby",
  "rb",
  "rust",
  "shell",
  "sh",
  "bash",
  "sql",
  "swift",
  "typescript",
  "ts",
  "tsx",
  "yaml",
  "yml",
  "haskell",
  "hs",
];

export const CATEGORY: Category[] = [...new Set([...APPLICATION_CATEGORIES, ...MAJOR_LANGUAGES])];

// Reports whether a category names a language alias supported by syntax highlighting.
export const isHighlightLanguage = (category: Category): boolean => MAJOR_LANGUAGES.includes(category);

// Uses the first supported tag as the rendering category and falls back to the Deck category when none qualifies.
export const getCategory = (category: Category, tags: string[]): Category => {
  const tagCategory = tags.find((tag) => APPLICATION_CATEGORIES.includes(tag) || isHighlightLanguage(tag));

  return tagCategory ?? category;
};

// Applies the Deck's all-or-any tag mode; an empty selection deliberately accepts every tag set.
export const isDeckTagSelectionMatching = (
  candidateTags: readonly string[],
  selectedTags: readonly string[],
  tagAndFilter: boolean
): boolean => {
  if (selectedTags.length === 0) return true;
  const candidates = new Set(candidateTags);
  if (tagAndFilter) return selectedTags.every((tag) => candidates.has(tag));
  return selectedTags.some((tag) => candidates.has(tag));
};

// Returns the requested Deck or throws when a caller's Deck reference no longer resolves.
export const mustFindDeckById = <TDeck extends { id: DeckId }>(decks: readonly TDeck[], id: DeckId): TDeck => {
  const deck = decks.find((candidate) => candidate.id === id);

  if (deck == null) throw new Error(`Deck not found: ${id}`);

  return deck;
};

export function getCardFilter(deck: Deck): CardFilter {
  return deck.cardFilter ?? { selectedTags: [], tagAndFilter: false };
}

export function getStudyFilter(deck: Deck): CardFilter {
  return deck.studyFilter ?? { selectedTags: [], tagAndFilter: false };
}
