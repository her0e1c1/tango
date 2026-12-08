import type React from "react";

import { DeckBasicFields } from "@/features/deck-form";
import { AppLayout } from "@/widgets/app-layout";
import { useDeckImportPageModel } from "../model/useDeckImportPageModel";
import { DeckImportView } from "./DeckImportView";

export const DeckImportPage: React.FC = () => {
  const model = useDeckImportPageModel();

  return (
    <AppLayout showHeader>
      <DeckImportView
        {...model.view}
        onChange={model.selectFile}
        onChooseAgain={model.chooseAgain}
        onSelectExample={model.selectExample}
        onImport={model.importPreview}
        deckSettings={<DeckBasicFields categories={model.categories} form={model.form} />}
        onDownloadExample={model.downloadExample}
        dark={model.dark}
        examples={model.examples}
      />
    </AppLayout>
  );
};
