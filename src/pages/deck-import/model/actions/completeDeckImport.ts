import { findCardById } from "@/entities/card";
import { type DeckId, getDecks } from "@/entities/deck";
import { showToast } from "@/shared/ui/toast";

import { deckImportStore } from "../store";

// Returns the Deck this import created, because the selection that identifies it is cleared here.
export function completeDeckImport(): DeckId | undefined {
  const { status, source, persistenceConfirmed } = deckImportStore.getState();
  if (
    !persistenceConfirmed ||
    status !== "importing" ||
    source.kind !== "selected" ||
    source.preparedImport === undefined
  )
    return undefined;

  const { destination, cards } = source.preparedImport;
  if (!getDecks().some((deck) => deck.id === destination.id)) return undefined;
  if (cards.some(({ id }) => findCardById(id) === undefined)) return undefined;

  showToast({
    messageKey: "deckImport.toast.imported",
    messageParams: { count: cards.length },
    tone: "success",
  });
  deckImportStore.setState({ status: "idle", source: { kind: "empty" } });
  return destination.id;
}
