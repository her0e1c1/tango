import type { DeckId } from "@/entities/deck";

import { getAuthUid } from "@/entities/auth";
import { createCard } from "@/entities/card";
import { createDeck } from "@/entities/deck";
import { updatePreferences } from "@/entities/preference";
import sampleCards from "../../../../../sample/build/output.json";

const SAMPLE_DECK_NAME = "Sample Deck";
const SAMPLE_VERSION = 1;

export async function addSampleDeck() {
  const uid = getAuthUid();
  const deckId: DeckId = `${uid}-sample-v${String(SAMPLE_VERSION)}`;
  await createDeck(uid, { id: deckId, name: SAMPLE_DECK_NAME });
  const results = await Promise.allSettled(
    sampleCards.map((card, index) => createCard(uid, { ...card, id: `${deckId}-card-${String(index + 1)}`, deckId }))
  );
  const failure = results.find((result) => result.status === "rejected");
  if (failure?.status === "rejected") throw failure.reason;
  updatePreferences({ loadSample: false });

  return {
    created: sampleCards.length,
    deckId,
  };
}
