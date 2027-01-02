import type { DeckFormFields } from "@/features/deck-form";

import { deckImportStore } from "../store";

// The preview outlives the Page in the store, so the settings entered for it must too.
export function keepDeckImportSettings(settings: DeckFormFields): void {
  const { status, source } = deckImportStore.getState();
  // A running import identifies its selection by reference and already holds the submitted settings.
  if (status !== "idle" || source.kind !== "selected" || source.preparedImport === undefined) return;
  const { preparedImport } = source;
  const destination = { ...preparedImport.destination, ...settings };
  deckImportStore.setState({ source: { ...source, preparedImport: { ...preparedImport, destination } } });
}
