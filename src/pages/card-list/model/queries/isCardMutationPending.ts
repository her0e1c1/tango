import type { CardListState } from "../store";

export function isCardMutationPending(state: Pick<CardListState, "mutationId">): boolean {
  return state.mutationId !== undefined;
}
