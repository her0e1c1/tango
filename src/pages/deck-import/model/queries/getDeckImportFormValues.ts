import type { DeckFormFields } from "@/features/deck-form";

import type { DeckImportState } from "../store";

// The prepared destination holds the suggested settings until a save attempt stores the submitted ones.
export function getDeckImportFormValues(state: DeckImportState): DeckFormFields {
  const destination = state.source.kind === "selected" ? state.source.preparedImport?.destination : undefined;
  return { name: destination?.name ?? "", category: destination?.category ?? "" };
}
