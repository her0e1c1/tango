import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useKey } from "react-use";

import { useDecks } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { isBareKey } from "@/shared/lib/submitOnShortcut";
import { routes } from "@/shared/router";

import { bootstrapSampleDeck } from "./actions/bootstrapSampleDeck";

export function useDeckListPageModel(dialogOpen: boolean) {
  const navigate = useNavigate();
  const decks = useDecks();
  const { loadSample } = usePreferences();

  useEffect(() => {
    void bootstrapSampleDeck();
  }, [decks, loadSample]);
  const goToSettings = () => {
    if (!dialogOpen) void navigate(routes.settings.to());
  };
  const goToImport = () => {
    if (!dialogOpen) void navigate(routes.deckImport.to());
  };
  useKey((event) => isBareKey(event, "s"), goToSettings, undefined, [goToSettings]);
  useKey((event) => isBareKey(event, "i"), goToImport, undefined, [goToImport]);
}
