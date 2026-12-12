import { getAuthUid } from "@/entities/auth";
import { getPreferences, type SwipeDirection } from "@/entities/preference";
import { abandonStudySession, getStudySession } from "@/entities/study-session";
import { showToast } from "@/shared/ui/toast";
import { showSwipeFeedback } from "../../lib/showSwipeFeedback";
import { studySessionPageStore } from "../store";
import { runStudyOperation } from "../studyOperations";

export async function abandonStudyPageSession(deckId: string, direction?: SwipeDirection): Promise<boolean> {
  const uid = getAuthUid();
  const { owner } = studySessionPageStore.getState();
  if (owner?.uid !== uid || owner.deckId !== deckId) return false;
  const session = getStudySession(deckId);
  if (session === undefined) return false;
  return (
    (await runStudyOperation(uid, session.sessionId, async () => {
      try {
        await abandonStudySession(deckId);
        const current = studySessionPageStore.getState().owner === owner && getAuthUid() === uid;
        if (current && direction !== undefined && getPreferences().appearance.showSwipeFeedback)
          showSwipeFeedback(direction);
        return current;
      } catch {
        if (studySessionPageStore.getState().owner === owner && getAuthUid() === uid)
          showToast({ messageKey: "toast.saveFailure", tone: "error" });
        return false;
      }
    })) ?? false
  );
}
