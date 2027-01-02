import { getAuthUid } from "@/entities/auth";
import { editDeck, getDecks, mustFindDeckById } from "@/entities/deck";
import { showToast } from "@/shared/ui/toast";
import { areFiltersEqual, getDeckFilterKey } from "../rules";
import { deckFilterStore } from "../store";
import type { DeckFilterValues, UpdateDeckFilterOptions } from "../types";

export function updateDeckFilterDraft(
  patch: Partial<DeckFilterValues>,
  { uid, deckId, draft, scope = "study" }: UpdateDeckFilterOptions
): void {
  const key = getDeckFilterKey(uid, deckId, scope);
  const queued = deckFilterStore.getState()[key];
  const previous = queued?.draft ?? draft;
  const submitted = { ...previous, ...patch };
  if (scope === "card" && patch.selectedTags?.length === 0) submitted.tagAndFilter = false;
  // An edit without a pending write failed to save, so the same selection may be submitted again.
  const unsaved = queued !== undefined && queued.saving === undefined;
  if (!unsaved && areFiltersEqual(previous, submitted)) return;

  // Submit complete selections serially so newer changes cannot overtake earlier writes,
  // and changing any field also retries fields retained from a failed save.
  const saving: Promise<void> = (queued?.saving ?? Promise.resolve()).then(async () => {
    let failed = false;
    try {
      const deck = mustFindDeckById(getDecks(), deckId);
      if (deck.uid !== uid) throw new Error("Deck owner does not match the authenticated user");
      await editDeck(
        uid,
        scope === "card" ? { id: deckId, cardFilter: submitted } : { id: deckId, studyFilter: submitted }
      );
    } catch {
      failed = true;
      if (getAuthUid() === uid) showToast({ messageKey: "deckFilter.saveError", tone: "error" });
    }
    // Only the latest write settles the edit; a newer one still owns it.
    if (deckFilterStore.getState()[key]?.saving === saving) {
      deckFilterStore.setState({ [key]: failed ? { draft: submitted } : undefined });
    }
  });
  deckFilterStore.setState({ [key]: { draft: submitted, saving } });
}
