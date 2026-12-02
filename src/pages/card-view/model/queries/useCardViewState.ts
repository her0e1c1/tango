import { useCard } from "@/entities/card";
import { getCategory, isHighlightLanguage, useDeck } from "@/entities/deck";
import { usePreferences } from "@/entities/preference";

export const useCardViewState = (cardId: string) => {
  const card = useCard(cardId);
  const deck = useDeck(card?.deckId);
  const preferences = usePreferences();
  if (card == null || deck == null) return;
  const category = getCategory(deck.category, card.tags);
  return {
    frontText: card.frontText,
    text: card.backText,
    category,
    code: isHighlightLanguage(category),
    dark: preferences.appearance.darkMode,
    fsrs: card.fsrs,
  };
};
