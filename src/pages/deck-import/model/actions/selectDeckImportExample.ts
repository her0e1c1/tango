import { type DeckImportExampleId, getLocalizedExamples } from "../../lib/examples";
import { selectDeckImportFile } from "./selectDeckImportFile";

export async function selectDeckImportExample(id: DeckImportExampleId, language: string): Promise<void> {
  const example = getLocalizedExamples(language).find((candidate) => candidate.id === id);
  if (example === undefined) return;
  // Examples use the same validation, account guard, lock, and retry identities as uploaded CSVs,
  // but keep their file name as the suggested Deck name so existing example Decks stay recognizable.
  await selectDeckImportFile(new File([example.csv], example.fileName, { type: "text/csv" }), example.fileName);
}
