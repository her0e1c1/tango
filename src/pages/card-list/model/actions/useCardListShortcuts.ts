import { useNavigate } from "react-router-dom";
import { useKey } from "react-use";
import { routes } from "@/shared/router";

export function useCardListShortcuts(dialogOpen: boolean) {
  const navigate = useNavigate();
  // Letter keys in the native sort control select options by name.
  const goToDeckList = (event: KeyboardEvent) => {
    if (!dialogOpen && !(event.target instanceof HTMLSelectElement)) void navigate(routes.deckList.to());
  };
  const goToSettings = (event: KeyboardEvent) => {
    if (!dialogOpen && !(event.target instanceof HTMLSelectElement)) void navigate(routes.settings.to());
  };
  useKey("t", goToDeckList, undefined, [goToDeckList]);
  useKey("s", goToSettings, undefined, [goToSettings]);
}
