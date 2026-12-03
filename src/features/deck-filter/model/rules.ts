import type { DeckFilterScope, DeckFilterValues } from "./types";

export const areFiltersEqual = (left: DeckFilterValues, right: DeckFilterValues): boolean =>
  left.tagAndFilter === right.tagAndFilter &&
  left.selectedTags.length === right.selectedTags.length &&
  left.selectedTags.every((tag, index) => tag === right.selectedTags[index]);

export const getDeckFilterKey = (uid: string, deckId: string, scope: DeckFilterScope): string =>
  JSON.stringify([uid, deckId, scope]);
