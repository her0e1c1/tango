import { getAuthUid } from "@/entities/auth";
import { getStudySession, setStudySessionIndex } from "@/entities/study-session";
import { showToast } from "@/shared/ui/toast";
import { studySessionPageStore as store } from "../store";

export async function updateStudyIndex(deckId: string, targetIndex: number): Promise<void> {
  const { owner, isSaving } = store.getState();
  if (owner?.deckId !== deckId || owner.uid !== getAuthUid() || isSaving) return;
  const session = getStudySession(deckId);
  if (session === undefined) return;
  store.setState({ isSaving: true });
  try {
    await setStudySessionIndex(deckId, targetIndex);
  } catch {
    const latest = getStudySession(deckId);
    if (store.getState().owner !== owner || getAuthUid() !== owner.uid) return;
    if (latest !== undefined && latest.sessionId !== session.sessionId) return;
    // Once saving unlocks, autoplay would otherwise repeat the same failing move and its message.
    store.setState((state) => ({ pageState: { ...state.pageState, autoPlay: false } }));
    showToast({ messageKey: "toast.saveFailure", tone: "error" });
  } finally {
    store.setState({ isSaving: false });
  }
}
