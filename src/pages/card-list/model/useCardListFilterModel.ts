import { useAuth } from "@/entities/auth";
import type { Deck } from "@/entities/deck";
import {
  clearDeckFilters,
  getDeckFilterState,
  updateDeckFilterDraft,
  useDeckFilterDraft,
  useDeckFilterSaveLifecycle,
} from "@/features/deck-filter";
import { getRemainingCardListTags } from "./queries/getRemainingCardListTags";

export function useCardListFilterModel(deck: Deck) {
  const { uid } = useAuth();
  // Include selections whose autosaves are still pending from another Page.
  const { state, setState } = useDeckFilterDraft(uid, deck, "card");
  useDeckFilterSaveLifecycle(state.pending, setState);
  const form = getDeckFilterState(state);
  const update = { scope: "card" as const, uid, deckId: deck.id, draft: state.draft, setState };

  return {
    values: state.draft,
    saving: form.saving,
    form,
    setSelectedTags: (selectedTags: string[]) => updateDeckFilterDraft({ selectedTags }, update),
    setTagAndFilter: (tagAndFilter: boolean) => updateDeckFilterDraft({ tagAndFilter }, update),
    removeTag: (tag: string) =>
      updateDeckFilterDraft({ selectedTags: getRemainingCardListTags(state.draft.selectedTags, tag) }, update),
    clear: () => clearDeckFilters(update),
  };
}
