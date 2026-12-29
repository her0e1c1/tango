import { getAuthUid } from "@/entities/auth";
import { getStudySession, setStudySessionIndex } from "@/entities/study-session";
import { showToast } from "@/shared/ui/toast";
import { studySessionPageStore as store } from "../store";

export async function updateStudyIndex(deckId: string, targetIndex: number): Promise<void> {
  const { owner, isSaving } = store.getState();
  if (owner?.deckId !== deckId || owner.uid !== getAuthUid() || isSaving) return;
  if (getStudySession(deckId) === undefined) return;
  store.setState({ isSaving: true });
  try {
    await setStudySessionIndex(deckId, targetIndex);
  } catch {
    if (store.getState().owner === owner && getAuthUid() === owner.uid)
      showToast({ messageKey: "toast.saveFailure", tone: "error" });
  } finally {
    store.setState({ isSaving: false });
  }
}
