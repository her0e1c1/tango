import { type Deck, getCategory, isHighlightLanguage } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";

import type { CardListState } from "../store";

export const useCardAnswerQuery = (deck: Deck, shownCard: CardListState["shownCard"]) => {
  const preferences = usePreferences();
  if (shownCard == null) return undefined;
  const category = getCategory(deck.category, shownCard.tags);
  return {
    id: shownCard.id,
    frontText: shownCard.frontText,
    tags: shownCard.tags,
    content: {
      text: shownCard.backText,
      category,
      code: isHighlightLanguage(category),
      dark: preferences.appearance.darkMode,
    },
  };
};
