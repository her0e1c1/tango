import type * as React from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { BackText, FrontText } from "@/entities/card";
import type { Deck } from "@/entities/deck";
import { DeckFilterForm } from "@/features/deck-filter";
import { DestructiveActionDialog } from "@/shared/ui/destructive-action-dialog";
import { AppLayout } from "@/widgets/app-layout";
import { RouteNotFound } from "@/widgets/route-not-found";

import { useCardAnswerModel } from "../model/useCardAnswerModel";
import { useCardDeletionModel } from "../model/useCardDeletionModel";
import { useCardListFilterModel } from "../model/useCardListFilterModel";
import { useCardListModel } from "../model/useCardListModel";
import { useCardListPageModel } from "../model/useCardListPageModel";
import { useCardListRouteModel } from "../model/useCardListRouteModel";
import { CardList } from "./CardList";

const CardDeletionDialog: React.FC = () => {
  const { t } = useTranslation();
  const { target, pending, cancel, confirm } = useCardDeletionModel();
  if (target == null) return null;

  return (
    <DestructiveActionDialog
      title={t("cardList.deletion.title")}
      targetLabel={t("cardList.deletion.targetLabel")}
      targetName={target.frontText}
      description={
        <>
          <p>{t("cardList.deletion.description")}</p>
          <p>{t("cardList.deletion.irreversible")}</p>
        </>
      }
      confirmLabel={t("cardList.deletion.confirm")}
      pending={pending}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
};

const CardListSection: React.FC<{ deck: Deck }> = ({ deck }) => {
  const filter = useCardListFilterModel(deck);
  const list = useCardListModel(deck, { values: filter.values, clear: filter.clear });
  const { answer, position, studyState, show, close } = useCardAnswerModel(deck, list.cards);

  return (
    <CardList
      deckName={deck.name}
      cards={list.cards}
      empty={list.empty}
      sortOrder={list.sortOrder}
      onSortOrderChange={list.changeSortOrder}
      sortDisabled={list.mutationPending}
      searchText={list.searchText}
      onSearchTextChange={list.changeSearchText}
      filterDisabled={list.mutationPending}
      disabled={list.mutationPending}
      onAddCard={list.goToCardCreate}
      filter={filter.values}
      filterSlot={
        <DeckFilterForm
          {...filter.values}
          setSelectedTags={filter.setSelectedTags}
          setTagAndFilter={filter.setTagAndFilter}
          disabled={list.mutationPending}
          tags={list.tags}
        />
      }
      onRemoveTag={filter.removeTag}
      onRetryFilter={filter.retry}
      deletedCardId={list.deletedCardId}
      card={{
        disabled: list.mutationPending,
        goToEdit: list.goToCardEdit,
        onCopyAnswer: list.copyAnswer,
        onDelete: list.requestDeletion,
      }}
      {...(answer != null
        ? {
            preview: {
              cardId: answer.id,
              title: answer.frontText,
              front:
                answer.content.category === "math" ? (
                  <FrontText viewMode text={answer.frontText} category="math" />
                ) : undefined,
              tags: answer.tags,
              studyState,
              children: <BackText {...answer.content} />,
              editDisabled: list.mutationPending,
              onEdit: (side) => list.goToCardEdit(answer.id, side),
              onClose: close,
              position,
              onShowCard: show,
            },
          }
        : {})}
      onShowCard={show}
    />
  );
};

const CardListContainer: React.FC<{ deck: Deck }> = ({ deck }) => {
  const { dialogOpen, answerOpen } = useCardListPageModel();

  return (
    <AppLayout showHeader={!answerOpen}>
      <CardDeletionDialog />
      <div className="contents" inert={dialogOpen}>
        <CardListSection deck={deck} />
      </div>
    </AppLayout>
  );
};

export const CardListPage: React.FC = () => {
  const { t } = useTranslation();
  const params = useParams();
  if (params.id === undefined) throw new Error("invalid deck id");
  const { deckId, deck } = useCardListRouteModel(params.id);
  if (deck == null) {
    return (
      <RouteNotFound title={t("cardList.deckNotFound.title")} description={t("cardList.deckNotFound.description")} />
    );
  }

  // Filter, dialog, and shown-card state belong to one Deck and must not survive a route change.
  return <CardListContainer key={deckId} deck={deck} />;
};
