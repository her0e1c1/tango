import type * as React from "react";
import { useEffect } from "react";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { useAuthSession } from "@/entities/auth";
import { resetDeckImportForAccount } from "./actions/resetDeckImportForAccount";
import { CATEGORY } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { useMountedGuard } from "@/shared/lib/useMountedGuard";
import { routes } from "@/shared/router";

import type { DeckImportExampleId } from "../lib/examples";
import { selectDeckImportExample } from "./actions/selectDeckImportExample";
import { downloadDeckImportExample } from "./actions/downloadDeckImportExample";
import { importDeck } from "./actions/importDeck";
import { keepDeckImportSettings } from "./actions/keepDeckImportSettings";
import { selectDeckImportFile } from "./actions/selectDeckImportFile";
import { useDeckImportState } from "./queries/useDeckImportState";
import { getDeckImportExamples } from "./queries/getDeckImportExamples";
import { resetDeckImportSelection } from "./actions/resetDeckImportSelection";
import { useDeckImportShortcuts } from "./actions/useDeckImportShortcuts";
import { useDeckImportFormState } from "./useDeckImportFormState";

export function useDeckImportPageModel() {
  const auth = useAuthSession();
  const uid = auth.status === "authenticated" ? auth.uid : undefined;
  const form = useDeckImportFormState();
  useEffect(() => () => keepDeckImportSettings(form.getValues()), [form]);
  useEffect(() => {
    if (uid !== undefined) resetDeckImportForAccount(uid);
  }, [uid]);
  const view = useDeckImportState(useWatch({ control: form.control, name: "category" }));
  const preferences = usePreferences();
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language;
  const navigate = useNavigate();
  const isMounted = useMountedGuard();
  useDeckImportShortcuts();

  // react-hooks/refs rejects passing the ref-reading callback to handleSubmit during render, so bind it per event.
  const importPreview = (event?: React.BaseSyntheticEvent) =>
    form.handleSubmit((settings) => {
      if (view.pending) return;
      void importDeck(settings).then((deckId) => {
        // Completing an import must not move a user who has left the Page that started it.
        if (deckId !== undefined && isMounted()) void navigate(routes.cardList.to(deckId), { replace: true });
      });
    })(event);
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
