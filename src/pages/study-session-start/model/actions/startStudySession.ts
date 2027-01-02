import { getCardsByDeckId } from "@/entities/card";
import { buildStudyCardOrder } from "../queries/buildStudyCardOrder";
import { getSaveFailureKey } from "@/shared/api";
import { showToast } from "@/shared/ui/toast";
import { getAuthUid } from "@/entities/auth";
import { type DeckId, getDecks } from "@/entities/deck";
import { getPreferences } from "@/entities/preference";
import { selectStudyCards, startStudy } from "@/entities/study-session";
import type { DeckFilterValues } from "@/features/deck-filter";
import { studySessionStartStore } from "../store";

export async function startStudySession(deckId: DeckId, filter: DeckFilterValues): Promise<string | undefined> {
  const deck = getDecks().find(({ id }) => id === deckId);
  if (deck === undefined) return;
  const uid = getAuthUid();
  if (uid === "" || deck.uid !== uid) return;
  if (studySessionStartStore.getState().pendingStart?.uid === uid) return;
  const { study } = getPreferences();
  // Use the current draft even when its autosave has not reached the Deck yet.
  const now = Date.now();
  // Read only this Deck's Cards, so Start stays fast however many Cards other Decks hold.
  const cards = selectStudyCards(getCardsByDeckId(deckId), filter);
  const cardOrderIds = buildStudyCardOrder(cards, study, now);
  if (cardOrderIds.length === 0) return;
  const pendingStart = { uid };
  studySessionStartStore.setState({ pendingStart });
  try {
    const sessionId = await startStudy({ deckId, cardOrderIds, uid, now });
    return getAuthUid() === uid ? sessionId : undefined;
  } catch (error) {
    if (getAuthUid() === uid) showToast({ messageKey: getSaveFailureKey(error, "toast.saveFailure"), tone: "error" });
    return;
  } finally {
    // An earlier account's result must not release a newer account's pending start.
    if (studySessionStartStore.getState().pendingStart === pendingStart)
      studySessionStartStore.setState({ pendingStart: undefined });
  }
}
