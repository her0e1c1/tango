import { useState } from "react";
import { useSnapshotTime } from "@/entities/card";
import { changeMemoryRange } from "./actions/changeMemoryRange";
import { toggleCardSide } from "./actions/toggleCardSide";
import { useCardViewState } from "./queries/useCardViewState";
import { getMemoryState } from "./queries/getMemoryState";

export function useCardViewPageModel(cardId: string | undefined) {
  if (cardId == null) throw new Error("invalid card id");
  const [memoryRange, setMemoryRange] = useState<"short" | "long">("short");
  const [showBackText, setShowBackText] = useState(true);
  const state = useCardViewState(cardId);
  const at = useSnapshotTime(cardId, state?.fsrs ?? null);
  const memory = getMemoryState(state?.fsrs ?? null, at, memoryRange);
  return state === undefined
    ? undefined
    : {
        ...state,
        cardId,
        memory,
        memoryRange,
        changeMemoryRange: (range: "short" | "long") => changeMemoryRange(setMemoryRange, range),
        showBackText,
        toggleSide: () => toggleCardSide(setShowBackText),
      };
}
