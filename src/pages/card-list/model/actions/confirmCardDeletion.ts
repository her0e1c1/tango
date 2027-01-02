import { getAuthUid } from "@/entities/auth";
import { deleteCard } from "@/entities/card";
import { getSaveFailureKey } from "@/shared/api";
import { showToast } from "@/shared/ui/toast";
import { cardListStore } from "../store";

export async function confirmCardDeletion(): Promise<void> {
  const { deletionTarget, mutationId: pendingMutationId } = cardListStore.getState();
  if (deletionTarget == null || pendingMutationId !== undefined) return;
  const mutationId = Symbol();
  cardListStore.setState({ mutationId });
  const uid = getAuthUid();
  let failureKey: string | undefined;
  try {
    await deleteCard(uid, deletionTarget.id);
  } catch (error) {
    failureKey = getSaveFailureKey(error, "cardList.toast.deleteFailure");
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
    ...(failureKey === undefined ? { deletedCardId: deletionTarget.id } : {}),
  });
  showToast(
    failureKey === undefined
      ? { messageKey: "cardList.toast.deleted", messageParams: { name: deletionTarget.frontText }, tone: "success" }
      : { messageKey: failureKey, tone: "error" }
  );
}
