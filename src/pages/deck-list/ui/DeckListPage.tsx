import type * as React from "react";

import { DeckDeletionDialog } from "@/features/deck-deletion";
import { AppLayout } from "@/widgets/app-layout";

import { useDeckListDeletionModel } from "../model/useDeckListDeletionModel";
import { useDeckListModel } from "../model/useDeckListModel";
import { useDeckListPageModel } from "../model/useDeckListPageModel";
import { DeckList } from "./DeckList";

const DeckListSection: React.FC<{
  isDeleting: (id: string) => boolean;
  onDelete: (id: string) => void;
  deletedDeckId: string | undefined;
}> = ({ isDeleting, onDelete, deletedDeckId }) => {
  const list = useDeckListModel();

  return (
    <DeckList
      sections={list.sections}
      empty={list.empty}
      deletedDeckId={deletedDeckId}
      onCreateDeck={list.createDeck}
      onImportDeck={list.importDeck}
      deckCard={{
        continuingDeckId: list.continuingDeckId,
        isPending: isDeleting,
        onClickEdit: list.editDeck,
        onClickName: list.openDeck,
        onClickView: list.viewDeck,
        onClickContinue: (id) => {
          void list.continueStudy(id);
        },
        onClickRestart: list.startStudy,
        onClickStudy: list.startStudy,
        onClickAddCards: list.addCards,
        onClickHistory: list.openHistory,
        onClickDownload: list.downloadDeck,
        onClickDelete: onDelete,
      }}
    />
  );
};

export const DeckListPage: React.FC = () => {
  // The dialog and the list share one deletion, so it is owned above both.
  const deletion = useDeckListDeletionModel();
  useDeckListPageModel(deletion.target != null);

  return (
    <AppLayout showHeader>
      {deletion.target != null && (
        <DeckDeletionDialog
          target={deletion.target}
          pending={deletion.pending}
          onCancel={deletion.cancel}
          onConfirm={deletion.confirm}
        />
      )}
      <DeckListSection
        isDeleting={deletion.isDeleting}
        onDelete={deletion.request}
        deletedDeckId={deletion.deletedDeckId}
      />
    </AppLayout>
  );
};
