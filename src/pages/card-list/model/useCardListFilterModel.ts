import { useAuth } from "@/entities/auth";
import type { Deck } from "@/entities/deck";
import { updateDeckFilterDraft, useDeckFilterDraft } from "@/features/deck-filter";

export function useCardListFilterModel(deck: Deck) {
  const { uid } = useAuth();
  // Include selections whose autosaves are still pending from another Page.
  const { values, saving, unsaved } = useDeckFilterDraft(uid, deck, "card");
  const update = { scope: "card" as const, uid, deckId: deck.id, draft: values };

  return {
    values,
    saving,
    retry: unsaved ? () => updateDeckFilterDraft({}, update) : undefined,
    setSelectedTags: (selectedTags: string[]) => updateDeckFilterDraft({ selectedTags }, update),
    setTagAndFilter: (tagAndFilter: boolean) => updateDeckFilterDraft({ tagAndFilter }, update),
    removeTag: (tag: string) =>
      updateDeckFilterDraft({ selectedTags: values.selectedTags.filter((selected) => selected !== tag) }, update),
    clear: () => updateDeckFilterDraft({ selectedTags: [] }, update),
  };
}
