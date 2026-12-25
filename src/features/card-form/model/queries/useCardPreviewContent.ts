import { type Control, useWatch } from "react-hook-form";

import type { CardContentInput } from "@/entities/card";
import { getCategory, isHighlightLanguage } from "@/entities/deck";

export function useCardPreviewContent(control: Control<CardContentInput>, deckCategory: string, dark: boolean) {
  const [text, tags] = useWatch({ control, name: ["backText", "tags"] });
  const category = getCategory(deckCategory, tags);
  return { text, category, code: isHighlightLanguage(category), dark };
}
