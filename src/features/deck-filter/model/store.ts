import { createStore } from "zustand/vanilla";
import type { DeckFilterValues } from "./types";

export interface DeckFilterEdit {
  draft: DeckFilterValues;
  // Absent after a failed write, whose draft stays available for retry.
  saving?: Promise<void>;
}

// Edits outlive a Page so navigation cannot restore an older filter or reorder saves.
// A successful latest write removes its edit and returns ownership to the Deck repository.
export const deckFilterStore = createStore<Partial<Record<string, DeckFilterEdit>>>()(() => ({}));
