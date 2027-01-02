import type * as React from "react";
import { useEffect, useRef } from "react";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useStore } from "zustand";

import { useAuthSession } from "@/entities/auth";
import { resetDeckImportForAccount } from "./actions/resetDeckImportForAccount";
import { useCards } from "@/entities/card";
import { CATEGORY, useDecks } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { useMountedGuard } from "@/shared/lib/useMountedGuard";
import { routes } from "@/shared/router";

import type { DeckImportExampleId } from "../lib/examples";
import { selectDeckImportExample } from "./actions/selectDeckImportExample";
import { downloadDeckImportExample } from "./actions/downloadDeckImportExample";
import { importDeckPreview as importDeckPreviewAction } from "./actions/importDeckPreview";
import { keepDeckImportSettings } from "./actions/keepDeckImportSettings";
import { selectDeckImportFile } from "./actions/selectDeckImportFile";
import { useDeckImportState } from "./queries/useDeckImportState";
import { getDeckImportExamples } from "./queries/getDeckImportExamples";
import { resetDeckImportSelection } from "./actions/resetDeckImportSelection";
import { completeDeckImport } from "./actions/completeDeckImport";
import { useDeckImportShortcuts } from "./actions/useDeckImportShortcuts";
import { deckImportStore } from "./store";
import { useDeckImportFormState } from "./useDeckImportFormState";

export function useDeckImportPageModel() {
  const auth = useAuthSession();
  const uid = auth.status === "authenticated" ? auth.uid : undefined;
  const form = useDeckImportFormState();
  useEffect(() => () => keepDeckImportSettings(form.getValues()), [form]);
  useEffect(() => {
    if (uid !== undefined) resetDeckImportForAccount(uid);
  }, [uid]);
  const view = useDeckImportState(uid, useWatch({ control: form.control, name: "category" }));
  const preferences = usePreferences();
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language;
  const navigate = useNavigate();
  const isMounted = useMountedGuard();
  const initiatedHere = useRef<boolean>(false);
  const decks = useDecks();
  const cards = useCards();
  const pendingImport = useStore(deckImportStore, (state) =>
    state.status === "importing" && state.persistenceConfirmed && state.source.kind === "selected"
      ? state.source.preparedImport
      : undefined
  );
  useDeckImportShortcuts();

  // react-hooks/refs rejects passing the ref-writing callback to handleSubmit during render, so bind it per event.
  const importPreview = (event?: React.BaseSyntheticEvent) =>
    form.handleSubmit((settings) => {
      if (view.pending) return;
      initiatedHere.current = true;
      void importDeckPreviewAction(settings);
    })(event);
  useEffect(() => {
    const deckId = completeDeckImport();
    if (deckId === undefined) return;
    if (initiatedHere.current && isMounted()) void navigate(routes.cardList.to(deckId), { replace: true });
    initiatedHere.current = false;
  }, [cards, decks, isMounted, navigate, pendingImport]);
  return {
    view,
    dark: preferences.appearance.darkMode,
    selectFile: (file: File) => void selectDeckImportFile(file),
    chooseAgain: resetDeckImportSelection,
    form,
    categories: CATEGORY,
    importPreview,
    examples: getDeckImportExamples(language),
    selectExample: (id: DeckImportExampleId) => void selectDeckImportExample(id, language),
    downloadExample: (id: DeckImportExampleId) => downloadDeckImportExample(id, language),
  };
}
