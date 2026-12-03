import { useAuth } from "@/entities/auth";
import type { Deck } from "@/entities/deck";
import { clearDeckFilters, updateDeckFilterDraft, useDeckFilterDraft } from "@/features/deck-filter";
import { getRemainingCardListTags } from "./queries/getRemainingCardListTags";

export function useCardListFilterModel(deck: Deck) {
  const { uid } = useAuth();
  // Include selections whose autosaves are still pending from another Page.
  const { values, saving } = useDeckFilterDraft(uid, deck, "card");
  const update = { scope: "card" as const, uid, deckId: deck.id, draft: values };

  return {
    values,
    saving,
    setSelectedTags: (selectedTags: string[]) => updateDeckFilterDraft({ selectedTags }, update),
    setTagAndFilter: (tagAndFilter: boolean) => updateDeckFilterDraft({ tagAndFilter }, update),
    removeTag: (tag: string) =>
      updateDeckFilterDraft({ selectedTags: getRemainingCardListTags(values.selectedTags, tag) }, update),
    clear: () => clearDeckFilters(update),
  };
}
