import { getAuthUid } from "@/entities/auth";
import { deleteCard } from "@/entities/card";
import { showToast } from "@/shared/ui/toast";
import { cardListStore } from "../store";

export async function confirmCardDeletion(): Promise<void> {
  const { deletionTarget, mutationId: pendingMutationId } = cardListStore.getState();
  if (deletionTarget == null || pendingMutationId !== undefined) return;
  const mutationId = Symbol();
  cardListStore.setState({ mutationId });
  const uid = getAuthUid();
  let failed = false;
  try {
    await deleteCard(uid, deletionTarget.id);
  } catch {
    failed = true;
  }
  // A reset detaches pending writes; their completion must not unlock a newer mutation.
  if (cardListStore.getState().mutationId !== mutationId) return;
  if (getAuthUid() !== uid) {
    cardListStore.setState({ mutationId: undefined });
    return;
  }
  // Both outcomes close the dialog; retry requires selecting the Card again.
  cardListStore.setState({
    deletionTarget: undefined,
    mutationId: undefined,
    ...(failed ? {} : { deletedCardId: deletionTarget.id }),
  });
  showToast(
    failed
      ? { messageKey: "cardList.toast.deleteFailure", tone: "error" }
      : { messageKey: "cardList.toast.deleted", messageParams: { name: deletionTarget.frontText }, tone: "success" }
  );
}
