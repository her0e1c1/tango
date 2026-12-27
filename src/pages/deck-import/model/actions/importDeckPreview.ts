import { getAuthUid } from "@/entities/auth";
import type { DeckFormFields } from "@/features/deck-form";
import { showToast } from "@/shared/ui/toast";
import { importFailureKey } from "../../lib/importFailure";
import { executePreparedDeckImport } from "./executePreparedDeckImport";
import { deckImportStore } from "../store";

export async function importDeckPreview(settings: DeckFormFields): Promise<boolean> {
  const { status, source: selection } = deckImportStore.getState();
  if (status !== "idle" || selection.kind !== "selected" || selection.preparedImport === undefined) return false;

  const uid = getAuthUid();
  // The destination ID stays fixed, so a retry with edited settings overwrites the same Deck.
  const { destination } = selection.preparedImport;
  const preparedImport = { ...selection.preparedImport, destination: { ...destination, ...settings } };
  const source = { ...selection, preparedImport };
  deckImportStore.setState({ status: "importing", source, persistenceConfirmed: false });
  try {
    await executePreparedDeckImport(preparedImport);
    if (getAuthUid() !== uid) {
      if (deckImportStore.getState().source === source)
        deckImportStore.setState({ status: "idle", source: { kind: "empty" } });
      return false;
    }
    if (deckImportStore.getState().source === source) deckImportStore.setState({ persistenceConfirmed: true });
    return true;
  } catch (error: unknown) {
    if (getAuthUid() === uid)
      showToast({ messageKey: importFailureKey(error) ?? "deckImport.toast.failure", tone: "error" });
    // Keep the prepared identities so retries cannot duplicate partially written data.
    if (deckImportStore.getState().source === source) deckImportStore.setState({ status: "idle" });
    return false;
  }
}
