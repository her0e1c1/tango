import type * as React from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { BackText, type Card } from "@/entities/card";
import { AppLayout } from "@/widgets/app-layout";
import { RouteNotFound } from "@/widgets/route-not-found";

import { useCardEditPageModel } from "../model/useCardEditPageModel";
import { useCardEditRouteModel } from "../model/useCardEditRouteModel";
import { CardEditor } from "./CardEditor";

const CardEditContainer: React.FC<{ card: Card }> = ({ card }) => {
  const model = useCardEditPageModel(card);

  return (
    <AppLayout showHeader>
      {model.navigationGuard}
      <CardEditor
        tagRowIds={model.tagRowIds}
        tagOptions={model.tagOptions}
        formatTag={model.formatTag}
        onAddTag={model.onAddTag}
        onRenameTag={model.onRenameTag}
        onRemoveTag={model.onRemoveTag}
        onSelectTag={model.onSelectTag}
        cardInfo={model.cardInfo}
        availableTags={model.availableTags}
        preview={<BackText {...model.preview} />}
        mathFront={model.preview.category === "math"}
        initialSide={model.initialSide}
        form={model.form}
        pending={model.pending}
        onCancel={model.onCancel}
        onSubmit={model.onSubmit}
      />
    </AppLayout>
  );
};

export const CardEditPage: React.FC = () => {
  const { t } = useTranslation();
  const params = useParams();
  if (params.id === undefined) throw new Error("invalid card id");
  const { cardId, card } = useCardEditRouteModel(params.id);

  if (card == null) {
    return (
      <RouteNotFound
        layout={AppLayout}
        title={t("cardForm.cardNotFound.title")}
        description={t("cardForm.cardNotFound.description")}
      />
    );
  }

  // Form state belongs to one route Card and must reset when the id changes.
  return <CardEditContainer key={cardId} card={card} />;
};
