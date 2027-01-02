import { calculateFsrsState, findCardById } from "@/entities/card";
import { planStudySessionSwipe } from "../queries/planStudySessionSwipe";
import { getPreferences, type SwipeAction, type SwipeDirection } from "@/entities/preference";
import { getStudySession } from "@/entities/study-session";
import { executeStudyOperation } from "./executeStudyOperation";
import { abandonStudyPageSession } from "./abandonStudyPageSession";
import { getAuthUid } from "@/entities/auth";

export async function submitStudyAction(
  deckId: string,
  action: SwipeAction,
  direction?: SwipeDirection
): Promise<boolean> {
  const session = getStudySession(deckId);
  if (session === undefined) return false;
  const cardId = session.cardOrderIds[session.currentIndex];
  const card = cardId === undefined ? undefined : findCardById(cardId);
  const plan = planStudySessionSwipe(session, card === undefined ? [] : [card], action);
  if (plan.effect === "none") return false;
  // The save and abandon actions own the page lock and visit ownership checks.
  if (plan.effect === "exit") return abandonStudyPageSession(deckId, direction);
  if (card === undefined) return false;
  const answeredAt = Date.now();
  await executeStudyOperation({
    id: crypto.randomUUID(),
    uid: getAuthUid(),
    deckId,
    sessionId: session.sessionId,
    cardId: card.id,
    currentIndex: session.currentIndex,
    cardCount: session.cardOrderIds.length,
    answeredAt,
    ...(plan.rating === undefined
      ? {}
      : { rating: plan.rating, fsrs: calculateFsrsState(card.fsrs, plan.rating, answeredAt) }),
    ...(direction === undefined || !getPreferences().appearance.showSwipeFeedback ? {} : { direction }),
  });
  return false;
}
