import { generateId } from "@/shared/lib/generateId";
import { ImportFailure } from "../../lib/importFailure";
import { authSessionStore, getAuthUid } from "@/entities/auth";
import { parseCsv, type DeckImportRow } from "../../lib/cardCsv";
import { deckImportStore } from "../store";
import { resetDeckImportForAccount } from "./resetDeckImportForAccount";
import type { PreparedDeckImport } from "./executePreparedDeckImport";

function prepareDeckImport(name: string, rows: DeckImportRow[], uid: string): PreparedDeckImport {
  if (uid === "") throw new ImportFailure("authentication");

  const deckId = generateId();
  return {
    uid,
    destination: { id: deckId, name },
    // Row-numbered CardIds make the standard CardId order follow the file, as for the Sample Deck.
    cards: rows.map(({ card }, index) => ({ ...card, id: `${deckId}-card-${String(index + 1)}`, deckId })),
  };
}

// Users edit the suggested Deck name before importing; uploaded files drop their extension from it.
export async function selectDeckImportFile(file: File, deckName = file.name.replace(/\.csv$/iu, "")): Promise<void> {
  const uid = getAuthUid();
  if (deckImportStore.getState().status !== "idle") return;

  const source = { kind: "empty" } as const;
  deckImportStore.setState({ status: "validating", ownerUid: uid, source });
  // Observe every confirmed account change, including changes while the Page is unmounted or React batches renders.
  const stopAuth = authSessionStore.subscribe((session) => {
    if (session.status === "authenticated" && session.uid !== uid) {
      if (deckImportStore.getState().source === source) resetDeckImportForAccount(session.uid);
      stopAuth();
    }
  });
  try {
    const bytes = await file.arrayBuffer();
    if (deckImportStore.getState().source !== source) return;
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw new ImportFailure("encoding");
    }
    const analysis = await parseCsv(text);
    if (deckImportStore.getState().source !== source) return;
    // A read may outlive the session that selected it; never prepare it for a different account.
    if (getAuthUid() !== uid) {
      resetDeckImportForAccount(getAuthUid());
      return;
    }
    const preparedImport =
      analysis.invalidCount === 0 && analysis.rows.length > 0
        ? prepareDeckImport(deckName, analysis.rows, uid)
        : undefined;
    deckImportStore.setState({
      status: "idle",
      source: { kind: "selected", preview: { fileName: file.name, analysis }, preparedImport },
    });
  } catch (error: unknown) {
    if (deckImportStore.getState().source !== source) return;
    if (getAuthUid() !== uid) {
      resetDeckImportForAccount(getAuthUid());
      return;
    }
    deckImportStore.setState({ status: "idle", source: { kind: "error", error } });
  } finally {
    stopAuth();
  }
}
