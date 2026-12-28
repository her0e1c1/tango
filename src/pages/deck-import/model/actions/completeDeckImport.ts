import { findCardById } from "@/entities/card";
import { getDecks } from "@/entities/deck";
import { showToast } from "@/shared/ui/toast";

import { deckImportStore } from "../store";

export function completeDeckImport(): boolean {
  const { status, source, persistenceConfirmed } = deckImportStore.getState();
  if (
    !persistenceConfirmed ||
    status !== "importing" ||
    source.kind !== "selected" ||
    source.preparedImport === undefined
  )
    return false;

  const { destination, cards } = source.preparedImport;
  if (!getDecks().some((deck) => deck.id === destination.id)) return false;
  if (cards.some(({ id }) => findCardById(id) === undefined)) return false;

  showToast({
    messageKey: "deckImport.toast.imported",
    messageParams: { count: cards.length },
    tone: "success",
  });
  deckImportStore.setState({ status: "idle", source: { kind: "empty" } });
  return true;
}
