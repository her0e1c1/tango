import { useState } from "react";
import { useStore } from "zustand";
import { type Deck, getCardFilter, getStudyFilter } from "@/entities/deck";
import { areFiltersEqual, getDeckFilterKey } from "./rules";
import { deckFilterStore } from "./store";
import type { DeckFilterScope } from "./types";

export const useDeckFilterDraft = (uid: string, deck: Deck, scope: DeckFilterScope = "study") => {
  const key = getDeckFilterKey(uid, deck.id, scope);
  const edit = useStore(deckFilterStore, (edits) => edits[key]);
  const saved = scope === "card" ? getCardFilter(deck) : getStudyFilter(deck);
  const opened = { key, saved, values: edit?.draft ?? saved };
  const [shown, setShown] = useState(opened);
  // Study keeps what it opened with; browsing also follows later saved changes once no write is in flight.
  const reopen =
    shown.key !== key || (scope === "card" && edit?.saving === undefined && !areFiltersEqual(shown.saved, saved));
  // The shown values outlive a settled edit, because the saved Deck may not reflect the write yet.
  const next = reopen
    ? opened
    : edit !== undefined && edit.draft !== shown.values
      ? { ...shown, values: edit.draft }
      : shown;
  if (next !== shown) setShown(next);
  return { values: next.values, saving: edit?.saving !== undefined };
};
