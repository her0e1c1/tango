import { getAuthUid } from "@/entities/auth";
import type { DeckFormFields } from "@/features/deck-form";
import { showToast } from "@/shared/ui/toast";
import { importFailureKey } from "../../lib/importFailure";
import { executePreparedDeckImport } from "./executePreparedDeckImport";
import { deckImportStore } from "../store";

// The import keeps running after leaving the Page, so this lasts as long as the save, unlike a Page's navigation guard.
const confirmUnload = (event: BeforeUnloadEvent) => event.preventDefault();

export async function importDeckPreview(settings: DeckFormFields): Promise<boolean> {
  const { status, source: selection } = deckImportStore.getState();
  if (status !== "idle" || selection.kind !== "selected" || selection.preparedImport === undefined) return false;

  // The destination ID stays fixed, so a retry with edited settings overwrites the same Deck.
  const { uid, destination } = selection.preparedImport;
  const preparedImport = { ...selection.preparedImport, destination: { ...destination, ...settings } };
  const source = { ...selection, preparedImport };
  deckImportStore.setState({ status: "importing", source, persistenceConfirmed: false });
  // Reloading or closing the tab now would leave a Deck with only some of its Cards.
  window.addEventListener("beforeunload", confirmUnload);
  try {
    await executePreparedDeckImport(preparedImport);
    if (getAuthUid() !== uid || deckImportStore.getState().source !== source) return false;
    deckImportStore.setState({ persistenceConfirmed: true });
    return true;
  } catch (error: unknown) {
    if (getAuthUid() === uid && deckImportStore.getState().source === source) {
      // Keep the prepared identities so retries cannot duplicate partially written data.
      deckImportStore.setState({ status: "idle" });
      showToast({ messageKey: importFailureKey(error) ?? "deckImport.toast.failure", tone: "error" });
    }
    return false;
  } finally {
    window.removeEventListener("beforeunload", confirmUnload);
    // Account changes defer cleanup until the pending write settles, including rejected writes.
    if (getAuthUid() !== uid && deckImportStore.getState().source === source)
      deckImportStore.setState({ status: "idle", ownerUid: undefined, source: { kind: "empty" } });
  }
}
