import type { DeckFormFields } from "@/features/deck-form";

import type { DeckImportState } from "../store";

// The prepared destination holds the suggested settings until leaving the Page or a save attempt stores the entered ones.
export function getDeckImportFormValues(state: DeckImportState): DeckFormFields {
  const destination = state.source.kind === "selected" ? state.source.preparedImport?.destination : undefined;
  return { name: destination?.name ?? "", category: destination?.category ?? "" };
}
