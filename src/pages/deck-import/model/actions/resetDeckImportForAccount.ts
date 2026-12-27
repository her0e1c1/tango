import { deckImportStore } from "../store";

export function resetDeckImportForAccount(uid: string): void {
  const { status, source } = deckImportStore.getState();
  if (
    status === "idle" &&
    source.kind === "selected" &&
    source.preparedImport !== undefined &&
    source.preparedImport.uid !== uid
  )
    deckImportStore.setState({ source: { kind: "empty" } });
}
