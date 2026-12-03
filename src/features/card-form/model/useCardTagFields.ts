import { useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";

import type { CardContentInput } from "@/entities/card";

import { addCardTag } from "./actions/addCardTag";
import { removeCardTag } from "./actions/removeCardTag";
import { renameCardTag } from "./actions/renameCardTag";
import { selectCardTag } from "./actions/selectCardTag";
import { getCardTagOptions } from "./queries/getCardTagOptions";

export function useCardTagFields(
  { control, getValues, setValue }: UseFormReturn<CardContentInput>,
  availableTags: string[]
) {
  const tags = useWatch({ control, name: "tags" });
  // Row identity is presentation state, separate from editable names and persisted Card fields.
  const [tagRowIds, setTagRowIds] = useState<string[]>(() => getValues("tags").map(() => crypto.randomUUID()));

  return {
    tagRowIds,
    tagOptions: getCardTagOptions(availableTags, tags),
    onAddTag: () => addCardTag("", getValues, setValue, setTagRowIds),
    onRenameTag: (index: number, name: string, trim = false) =>
      renameCardTag({ index, name, trim }, getValues, setValue),
    onRemoveTag: (index: number) => removeCardTag(index, getValues, setValue, setTagRowIds),
    onSelectTag: (name: string, selected: boolean) =>
      selectCardTag({ name, selected }, getValues, setValue, setTagRowIds),
  };
}
