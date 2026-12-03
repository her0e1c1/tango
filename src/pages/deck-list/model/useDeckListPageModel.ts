import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useKey } from "react-use";

import { useDecks } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { routes } from "@/shared/router";

import { bootstrapSampleDeck } from "./actions/bootstrapSampleDeck";

export function useDeckListPageModel() {
  const navigate = useNavigate();
  const decks = useDecks();
  const { loadSample } = usePreferences();

  useEffect(() => {
    void bootstrapSampleDeck();
  }, [decks, loadSample]);
  useKey("s", () => void navigate(routes.settings.to()));
  useKey("i", () => void navigate(routes.deckImport.to()));
}
