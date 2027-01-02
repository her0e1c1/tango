import { type CardFilter, isDeckTagSelectionMatching } from "@/entities/deck/@x/card";
import { cardContentSchema } from "./schema";
import type { Card, CardContentInput, CardId, CardRaw } from "./types";

const cardContentFields: ReadonlySet<string> = new Set(["frontText", "backText", "tags", "uniqueKey"]);
// Narrows an arbitrary validation path segment to a Card content field that callers can display safely.
const isCardContentField = (field: PropertyKey | undefined): field is keyof CardRaw =>
  typeof field === "string" && cardContentFields.has(field);

type CardContentErrors = Partial<Record<keyof CardRaw, { field: keyof CardRaw; reason: "required" | "invalid" }>>;

// Validates Card content and returns at most the first error for each recognized field.
export const getCardContentValidationErrors = (card: CardRaw): CardContentErrors => {
  const validation = cardContentSchema.safeParse(card);
  if (validation.success) return {};

  // Keep Zod issue paths inside the Entity boundary so feature adapters only handle Card fields.
  const errors: CardContentErrors = {};
  for (const issue of validation.error.issues) {
    const [field] = issue.path;
    if (isCardContentField(field) && errors[field] === undefined)
      errors[field] = { field, reason: issue.code === "custom" ? "required" : "invalid" };
  }
  return errors;
};

// Selects Cards owned by the requested Deck while preserving their original order.
export const filterCardsByDeckId = (cards: Card[], deckId: string): Card[] =>
  cards.filter((card) => card.deckId === deckId);

// Returns the requested Card or throws when a caller's Card reference no longer resolves.
export const mustFindCardById = (cards: readonly Card[], id: CardId): Card => {
  const card = cards.find((candidate) => candidate.id === id);

  if (card == null) throw new Error(`Card not found: ${id}`);

  return card;
};

// Numeric collation keeps row-numbered CardIds such as `deck-card-2` before `deck-card-10`, so imported and
// Sample Deck Cards follow their source order.
const cardIdCollator = new Intl.Collator(undefined, { numeric: true });
export const compareCardIds = (left: CardId, right: CardId): number => cardIdCollator.compare(left, right);

// Lists the Cards whose Deck is loaded and owned by the Card's owner, in a stable CardId order.
export const listVisibleCards = (
  cardsById: Readonly<Record<CardId, Card>>,
  decks: readonly { id: string; uid: string }[]
): Card[] => {
  const ownerByDeckId = new Map(decks.map((deck) => [deck.id, deck.uid]));
  return Object.values(cardsById)
    .filter((card) => ownerByDeckId.get(card.deckId) === card.uid)
    .sort((left, right) => compareCardIds(left.id, right.id));
};

export function filterCardsByTags(cards: Card[], filter: CardFilter): Card[] {
  if (filter.selectedTags.length === 0) return cards;
  return cards.filter((card) => isDeckTagSelectionMatching(card.tags, filter.selectedTags, filter.tagAndFilter));
}

const hasSameTags = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every((tag, index) => tag === right[index]);

// Keeps only the fields that differ, so saving them leaves other fields as another client last saved them.
export const getCardContentChanges = (
  opening: CardContentInput,
  values: CardContentInput
): Partial<CardContentInput> => ({
  ...(values.frontText === opening.frontText ? {} : { frontText: values.frontText }),
  ...(values.backText === opening.backText ? {} : { backText: values.backText }),
  ...(hasSameTags(values.tags, opening.tags) ? {} : { tags: [...values.tags] }),
});

// Reports whether the Card holds every given field; omitted fields may hold any value.
export const hasCardContent = (card: CardContentInput, content: Partial<CardContentInput>): boolean =>
  (content.frontText === undefined || card.frontText === content.frontText) &&
  (content.backText === undefined || card.backText === content.backText) &&
  (content.tags === undefined || hasSameTags(card.tags, content.tags));
