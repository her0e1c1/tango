import type { CardFilter, Deck } from "@/entities/deck";

export type DeckFilterValues = CardFilter;

export type DeckFilterScope = "study" | "card";

export interface UpdateDeckFilterOptions {
  scope?: DeckFilterScope;
  uid: string;
  deckId: Deck["id"];
  draft: DeckFilterValues;
}
