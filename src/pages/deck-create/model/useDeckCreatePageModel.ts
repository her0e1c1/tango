import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useStore } from "zustand";

import { CATEGORY, useDeck } from "@/entities/deck";
import { useResetStoreOnMount } from "@/shared/lib/useResetStoreOnMount";
import { routes, useNavigationGuard } from "@/shared/router";

import { completeDeckCreation } from "./actions/completeDeckCreation";
import { type SubmittedDeck, submitDeckCreation } from "./actions/submitDeckCreation";
import { deckCreatePageStore } from "./store";
import { useDeckCreateFormState } from "./useDeckCreateFormState";

export function useDeckCreatePageModel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const form = useDeckCreateFormState();
  const pending = useStore(deckCreatePageStore, (state) => state.mutationId !== undefined);
  const [target, setTarget] = useState<SubmittedDeck | undefined>(undefined);
  const createdDeck = useDeck(target?.deckId);
  const guard = useNavigationGuard(
    form.formState.isDirty || pending,
    // Leaving discards nothing once creation has started, so the unsaved-changes wording would be wrong.
    pending
      ? {
          title: t("deckForm.create.leave.title"),
          description: t("deckForm.create.leave.description"),
          keepEditingLabel: t("deckForm.create.leave.stay"),
          discardLabel: t("deckForm.create.leave.confirm"),
        }
      : undefined
  );
  useResetStoreOnMount(deckCreatePageStore);

  const onSubmit = form.handleSubmit(async (values) => {
    const submitted = await submitDeckCreation(values);
    if (submitted !== undefined) setTarget(submitted);
  });
  useEffect(() => {
    if (target === undefined || createdDeck === undefined) return;
    if (!completeDeckCreation(target)) return;
    const to = routes.cardList.to(target.deckId);
    void guard.allowNavigation({ historyAction: "REPLACE", to }, () => navigate(to, { replace: true }));
  }, [createdDeck, guard, navigate, target]);

  return {
    categories: CATEGORY,
    form,
    pending,
    navigationGuard: guard.element,
    onCancel: () => void navigate(routes.deckList.to()),
    onSubmit,
  };
}
