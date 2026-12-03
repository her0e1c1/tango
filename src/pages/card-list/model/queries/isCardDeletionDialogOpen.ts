import type { CardListState } from "../store";

export function isCardDeletionDialogOpen(state: Pick<CardListState, "deletionTarget">): boolean {
  return state.deletionTarget != null;
}
