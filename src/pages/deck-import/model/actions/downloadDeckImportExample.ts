import { downloadTextFile } from "@/shared/files";
import { type DeckImportExampleId, getLocalizedExamples } from "../../lib/examples";

export function downloadDeckImportExample(id: DeckImportExampleId, language: string): void {
  const example = getLocalizedExamples(language).find((candidate) => candidate.id === id);
  if (example === undefined) return;
  downloadTextFile(example.csv, example.fileName, "text/csv;charset=utf-8");
}
