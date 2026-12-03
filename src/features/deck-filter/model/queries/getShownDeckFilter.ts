import { areFiltersEqual } from "../rules";
import type { DeckFilterEdit } from "../store";
import type { DeckFilterScope, DeckFilterValues } from "../types";

export interface ShownDeckFilter {
  key: string;
  saved: DeckFilterValues;
  values: DeckFilterValues;
}

interface DeckFilterSource {
  key: string;
  scope: DeckFilterScope;
  saved: DeckFilterValues;
  edit: DeckFilterEdit | undefined;
}

export function getShownDeckFilter(shown: ShownDeckFilter, source: DeckFilterSource): ShownDeckFilter {
  const { key, scope, saved, edit } = source;
  // Study keeps what it opened with; browsing also follows later saved changes once no write is in flight.
  const followsSaved = scope === "card" && edit?.saving === undefined && !areFiltersEqual(shown.saved, saved);
  if (shown.key !== key || followsSaved) return { key, saved, values: edit?.draft ?? saved };
  // The shown values outlive a settled edit: an anonymous write can settle before the saved Deck reflects it.
  if (edit !== undefined && edit.draft !== shown.values) return { ...shown, values: edit.draft };
  return shown;
}
