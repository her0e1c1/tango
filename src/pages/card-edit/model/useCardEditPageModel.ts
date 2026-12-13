import { useFormState } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { type Card, useCard, useCardsByDeckId } from "@/entities/card";
import { useDeck } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";
import { useCardPreviewContent, useCardTagFields } from "@/features/card-form";
import { useMountedGuard } from "@/shared/lib/useMountedGuard";
import { routes, useNavigationGuard } from "@/shared/router";

import { submit } from "./actions/submit";
import { useCardEditFormState } from "./useCardEditFormState";

export function useCardEditRouteModel(cardId: string | undefined) {
  if (cardId == null) throw new Error("invalid card id");
  const card = useCard(cardId);
  return { cardId, card };
}

export function useCardEditPageModel(card: Card) {
  const { snapshot, form } = useCardEditFormState(card);
  const preferences = usePreferences();
  const deck = useDeck(snapshot.deckId);
  const navigate = useNavigate();
  const { isDirty, isSubmitting } = useFormState({ control: form.control });
  const guard = useNavigationGuard(isDirty || isSubmitting);
  const isMounted = useMountedGuard();
  const cardListPath = routes.cardList.to(snapshot.deckId);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!isMounted()) return;
    const submitted = await submit({ cardId: snapshot.id, opening: snapshot, values });
    if (!submitted || !isMounted()) return;
    void guard.allowNavigation({ historyAction: "REPLACE", to: cardListPath }, () =>
      navigate(cardListPath, { replace: true })
    );
  });
  const { tags: availableTags } = useCardsByDeckId(snapshot.deckId);
  const tagFields = useCardTagFields(form, availableTags);
  const preview = useCardPreviewContent(form.control, deck?.category ?? "", preferences.appearance.darkMode);

  return {
    form,
    preview,
    cardInfo: {
      id: snapshot.id,
      uniqueKey: snapshot.uniqueKey,
      ...(snapshot.createdAt ? { createdAt: snapshot.createdAt } : {}),
    },
    availableTags,
    ...tagFields,
    navigationGuard: guard.element,
    onCancel: () => void navigate(-1),
    pending: isSubmitting,
    onSubmit,
  };
}
