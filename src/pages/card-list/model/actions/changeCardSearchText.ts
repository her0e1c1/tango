import { cardListStore } from "../store";

export function changeCardSearchText(searchText: string): void {
  const state = cardListStore.getState();
  if (state.mutationId !== undefined || state.deletionTarget != null) return;
  cardListStore.setState({ searchText });
}
