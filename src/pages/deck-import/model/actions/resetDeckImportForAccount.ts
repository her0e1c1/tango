import { deckImportStore } from "../store";

export function resetDeckImportForAccount(uid: string): void {
  const { status, source, ownerUid } = deckImportStore.getState();
  const selectionUid = ownerUid ?? (source.kind === "selected" ? source.preparedImport?.uid : undefined);
  if (status !== "importing" && selectionUid !== undefined && selectionUid !== uid)
    deckImportStore.setState({ status: "idle", ownerUid: undefined, source: { kind: "empty" } });
}
