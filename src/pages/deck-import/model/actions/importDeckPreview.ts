import { getAuthUid } from "@/entities/auth";
import type { DeckFormFields } from "@/features/deck-form";
import { showToast } from "@/shared/ui/toast";
import { importFailureKey } from "../../lib/importFailure";
import { executePreparedDeckImport } from "./executePreparedDeckImport";
import { deckImportStore } from "../store";

export async function importDeckPreview(settings: DeckFormFields): Promise<boolean> {
  const { status, source: selection } = deckImportStore.getState();
  if (status !== "idle" || selection.kind !== "selected" || selection.preparedImport === undefined) return false;

  // The destination ID stays fixed, so a retry with edited settings overwrites the same Deck.
  const { uid, destination } = selection.preparedImport;
  const preparedImport = { ...selection.preparedImport, destination: { ...destination, ...settings } };
  const source = { ...selection, preparedImport };
  deckImportStore.setState({ status: "importing", source, persistenceConfirmed: false });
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
    // Account changes defer cleanup until the pending write settles, including rejected writes.
    if (getAuthUid() !== uid && deckImportStore.getState().source === source)
      deckImportStore.setState({ status: "idle", ownerUid: undefined, source: { kind: "empty" } });
  }
}
