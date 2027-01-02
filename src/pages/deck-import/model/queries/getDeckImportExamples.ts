import { getLocalizedExamples } from "../../lib/examples";
import { getDeckImportCardPreview } from "./getDeckImportCardPreview";

export function getDeckImportExamples(language: string) {
  return getLocalizedExamples(language).map((example) => ({
    ...example,
    cards: example.cards.map((card) => getDeckImportCardPreview(card, "")),
  }));
}
