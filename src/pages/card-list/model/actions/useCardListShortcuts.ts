import { useNavigate } from "react-router-dom";
import { useKey } from "react-use";
import { isBareKey } from "@/shared/lib/submitOnShortcut";
import { routes } from "@/shared/router";

// Letter keys type in the search box and select options by name in the native sort control.
const usesLetterKeys = (target: EventTarget | null) =>
  target instanceof Element && target.matches("input[type='search'], select");

export function useCardListShortcuts(dialogOpen: boolean) {
  const navigate = useNavigate();
  const goToDeckList = (event: KeyboardEvent) => {
    if (!dialogOpen && !usesLetterKeys(event.target)) void navigate(routes.deckList.to());
  };
  const goToSettings = (event: KeyboardEvent) => {
    if (!dialogOpen && !usesLetterKeys(event.target)) void navigate(routes.settings.to());
  };
  useKey((event) => isBareKey(event, "t"), goToDeckList, undefined, [goToDeckList]);
  useKey((event) => isBareKey(event, "s"), goToSettings, undefined, [goToSettings]);
}
