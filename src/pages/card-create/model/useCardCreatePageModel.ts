import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFormState } from "react-hook-form";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { type CardContentInput, cardContentInputSchema, useCard, useCardsByDeckId } from "@/entities/card";
import { useDeck } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { useCardPreviewContent, useCardTagFields } from "@/features/card-form";
import { routes, useNavigationGuard } from "@/shared/router";
import { showToast } from "@/shared/ui/toast";

import { submit as submitAction } from "./actions/submit";

export function useCardCreatePageModel(deckId: string) {
  const deck = useDeck(deckId);
  const preferences = usePreferences();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [pending, setPending] = useState<{ id: string; name: string } | undefined>(undefined);
  const createdCard = useCard(pending?.id);
  const completedId = useRef<string | undefined>(undefined);
  const destination = routes.cardList.to(deckId);
  const form = useForm<CardContentInput>({
    defaultValues: { frontText: "", backText: "", tags: [] },
    resolver: zodResolver(cardContentInputSchema),
  });
  const { isDirty, isSubmitting } = useFormState({ control: form.control });
  const isCreating = isSubmitting || pending !== undefined;
  const guard = useNavigationGuard(
    isDirty || isCreating,
    // Leaving discards nothing once creation has started, so the unsaved-changes wording would be wrong.
    isCreating
      ? {
          title: t("cardForm.create.leave.title"),
          description: t("cardForm.create.leave.description"),
          keepEditingLabel: t("navigationGuard.stay"),
          discardLabel: t("navigationGuard.leave"),
        }
      : undefined
  );

  async function onSubmit(values: CardContentInput): Promise<void> {
    if (pending !== undefined) return;
    setPending(await submitAction({ deckId, values }));
  }

  useEffect(() => {
    if (pending === undefined || createdCard === undefined || completedId.current === pending.id) return;
    completedId.current = pending.id;
    showToast({ messageKey: "cardForm.toast.created", messageParams: { name: pending.name }, tone: "success" });
    void guard.allowNavigation({ historyAction: "REPLACE", to: destination }, () =>
      navigate(destination, { replace: true })
    );
  }, [createdCard, destination, guard, navigate, pending]);

  const { tags: availableTags } = useCardsByDeckId(deckId);
  const tagFields = useCardTagFields(form, availableTags);
  const preview = useCardPreviewContent(form.control, deck?.category ?? "", preferences.appearance.darkMode);

  return {
    form,
    preview,
    availableTags,
    ...tagFields,
    navigationGuard: guard.element,
    onCancel: () => void navigate(destination),
    pending: pending !== undefined,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
