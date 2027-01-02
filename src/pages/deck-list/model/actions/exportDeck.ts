import { filterCardsByDeckId, getCards } from "@/entities/card";
import { getDecks, mustFindDeckById, type DeckId } from "@/entities/deck";
import { showToast } from "@/shared/ui/toast";
import { downloadDeckCsv } from "../../lib/deckCsv";

export function exportDeck(id: DeckId): void {
  const deck = mustFindDeckById(getDecks(), id);
  const cards = filterCardsByDeckId(getCards(), id);
  // Import rejects a file without rows, so an empty Deck has nothing worth saving.
  if (cards.length === 0) {
    showToast({ messageKey: "deckList.toast.noCardsToDownload", tone: "error" });
    return;
  }
  void downloadDeckCsv(deck, cards);
}
