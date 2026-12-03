import { useState } from "react";
import { useStore } from "zustand";
import { type Deck, getCardFilter, getStudyFilter } from "@/entities/deck";
import { getShownDeckFilter } from "./queries/getShownDeckFilter";
import { getDeckFilterKey } from "./rules";
import { deckFilterStore } from "./store";
import type { DeckFilterScope } from "./types";

export const useDeckFilterDraft = (uid: string, deck: Deck, scope: DeckFilterScope = "study") => {
  const key = getDeckFilterKey(uid, deck.id, scope);
  const edit = useStore(deckFilterStore, (edits) => edits[key]);
  const saved = scope === "card" ? getCardFilter(deck) : getStudyFilter(deck);
  const [shown, setShown] = useState(() => ({ key, saved, values: edit?.draft ?? saved }));
  const next = getShownDeckFilter(shown, { key, scope, saved, edit });
  if (next !== shown) setShown(next);
  return { values: next.values, saving: edit?.saving !== undefined };
};
