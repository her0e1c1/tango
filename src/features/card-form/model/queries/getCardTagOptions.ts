import { getNameCollator } from "@/shared/lib/intlFormat";

export function getCardTagOptions(
  availableTags: readonly string[],
  draftTags: readonly string[],
  language: string
): string[] {
  return [...new Set([...availableTags, ...draftTags])]
    .filter((tag) => tag.trim().length > 0)
    .sort(getNameCollator(language).compare);
}
