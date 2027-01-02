import { useNavigate } from "react-router-dom";
import { useKey } from "react-use";

import { isBareKey } from "@/shared/lib/submitOnShortcut";
import { routes } from "@/shared/router";

// Letters typed into the Deck settings must stay in the field instead of leaving the page.
const isTyping = (event: KeyboardEvent) =>
  event.target instanceof Element && event.target.closest("input, select, textarea") !== null;

export function useDeckImportShortcuts(): void {
  const navigate = useNavigate();
  useKey(
    (event) => isBareKey(event, "t") && !isTyping(event),
    () => void navigate(routes.deckList.to())
  );
  useKey(
    (event) => isBareKey(event, "s") && !isTyping(event),
    () => void navigate(routes.settings.to())
  );
}
