import type { CardFilter, Category, Deck, DeckId } from "./types";

const APPLICATION_CATEGORIES: Category[] = ["raw", "math"];

const LANGUAGES: Category[] = [
  "c",
  "cpp",
  "csharp",
  "css",
  "go",
  "html",
  "java",
  "javascript",
  "jsx",
  "json",
  "kotlin",
  "markdown",
  "php",
  "python",
  "ruby",
  "rust",
  "shell",
  "sql",
  "swift",
  "typescript",
  "tsx",
  "yaml",
  "haskell",
];

// Other names of the languages above. Card tags may use them, and Decks saved earlier may hold them.
const LANGUAGE_ALIASES: ReadonlyMap<Category, Category> = new Map([
  ["cs", "csharp"],
  ["golang", "go"],
  ["js", "javascript"],
  ["md", "markdown"],
  ["py", "python"],
  ["rb", "ruby"],
  ["sh", "shell"],
  ["bash", "shell"],
  ["ts", "typescript"],
  ["yml", "yaml"],
  ["hs", "haskell"],
]);

export const CATEGORY: Category[] = [...APPLICATION_CATEGORIES, ...LANGUAGES];

// Offers a language under the alias that the Deck already holds, so that editing the Deck keeps its stored value.
export const getCategoryOptions = (savedCategory: Category): Category[] =>
  CATEGORY.map((category) => (category === LANGUAGE_ALIASES.get(savedCategory) ? savedCategory : category));

// Reports whether a category names a language, or an alias of one, supported by syntax highlighting.
export const isHighlightLanguage = (category: Category): boolean =>
  LANGUAGES.includes(category) || LANGUAGE_ALIASES.has(category);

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
