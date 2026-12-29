import { cardListStore } from "../store";

export function changeCardSearchText(searchText: string): void {
  cardListStore.setState({ searchText });
}
