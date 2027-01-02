import type { DeckId } from "@/entities/deck";
import type { DeckFormFields } from "@/features/deck-form";

import { completeDeckImport } from "./completeDeckImport";
import { importDeckPreview } from "./importDeckPreview";

export async function importDeck(settings: DeckFormFields): Promise<DeckId | undefined> {
  return (await importDeckPreview(settings)) ? completeDeckImport() : undefined;
}
