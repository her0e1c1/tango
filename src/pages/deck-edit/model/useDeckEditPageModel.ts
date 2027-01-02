import { useTranslation } from "react-i18next";
import { useStore } from "zustand";

import { type Deck, getCategoryOptions } from "@/entities/deck";
import { getDeckDeletionTarget } from "@/features/deck-deletion";
import { useMountedGuard } from "@/shared/lib/useMountedGuard";
import { useResetStoreOnMount } from "@/shared/lib/useResetStoreOnMount";
import { routes, useNavigationGuard, useReturnToList } from "@/shared/router";

import { cancelDeletion } from "./actions/cancelDeletion";
import { confirmDeletion } from "./actions/confirmDeletion";
import { requestDeletion } from "./actions/requestDeletion";
import { submitDeckEdit } from "./actions/submitDeckEdit";
import { deckEditPageStore } from "./store";
import { useDeckEditFormState } from "./useDeckEditFormState";

export function useDeckEditPageModel(deck: Deck) {
  const { t } = useTranslation();
  const form = useDeckEditFormState(deck);
  const { isDirty, isSubmitting } = form.formState;
  const isMounted = useMountedGuard();
  const deletionTarget = useStore(deckEditPageStore, (state) => state.deletionTarget);
  const deletionPending = useStore(deckEditPageStore, (state) => state.deletionId !== undefined);
  const guard = useNavigationGuard(
    isDirty || isSubmitting,
    isSubmitting
      ? {
          title: t("navigationGuard.saving.title"),
          description: t("navigationGuard.saving.description"),
          keepEditingLabel: t("navigationGuard.stay"),
          discardLabel: t("navigationGuard.leave"),
        }
      : undefined
  );
  useResetStoreOnMount(deckEditPageStore);

  const { intent, returnToList } = useReturnToList(routes.deckList.to());
  const onSubmit = form.handleSubmit(async (values) => {
    // Validation can finish after the originating form was replaced.
    if (!isMounted()) return;
    const saved = await submitDeckEdit(deck, values);
    if (!(saved && isMounted())) return;
    await guard.allowNavigation(intent, returnToList);
  });

  return {
    form,
    categories: getCategoryOptions(deck.category),
    deckSaveDisabled: deletionPending,
    isSubmitting,
    navigationGuard: guard.element,
    deletionTarget: guard.isBlocked ? undefined : getDeckDeletionTarget(deletionTarget),
    deletionPending,
    onCancel: () => void returnToList(),
    onSubmit,
    requestDeletion: () => requestDeletion(deck.id),
    cancelDeletion,
    confirmDeletion: async () => {
      if (!isMounted()) return;
      const deleted = await confirmDeletion();
      if (deleted && isMounted()) await guard.allowNavigation(intent, returnToList);
    },
  };
}
