import { authSessionStore, getAuthUid } from "@/entities/auth";
import { cardStore, findCardById } from "@/entities/card";
import { type DeckId, deckStore, getDecks } from "@/entities/deck";
import { showToast } from "@/shared/ui/toast";

import { deckImportStore } from "../store";

// Runs outside the Page, which may be gone before the saved Deck and Cards reach the stores.
// Returns the Deck this import created, because the selection that identifies it is cleared here.
export async function completeDeckImport(): Promise<DeckId | undefined> {
  const { source } = deckImportStore.getState();
  if (source.kind !== "selected" || source.preparedImport === undefined) return undefined;

  const { uid, destination, cards } = source.preparedImport;
  const isAvailable = () =>
    getDecks().some((deck) => deck.id === destination.id) && cards.every(({ id }) => findCardById(id) !== undefined);
  await new Promise<void>((resolve) => {
    const check = () => {
      // The stores never receive this import after an account change, so that ends the wait too.
      if (getAuthUid() === uid && !isAvailable()) return;
      for (const stop of stops) stop();
      resolve();
    };
    const stops = [deckStore.subscribe(check), cardStore.subscribe(check), authSessionStore.subscribe(check)];
    check();
  });

  deckImportStore.setState({ status: "idle", source: { kind: "empty" } });
  if (getAuthUid() !== uid) return undefined;
  showToast({
    messageKey: "deckImport.toast.imported",
    messageParams: { count: cards.length },
    tone: "success",
  });
  return destination.id;
}
