import { useState } from "react";
import { useSnapshotTime } from "@/entities/card";
import { toggleCardSide } from "./actions/toggleCardSide";
import { useCardViewState } from "./queries/useCardViewState";
import { getMemoryState } from "./queries/getMemoryState";

export function useCardViewPageModel(cardId: string | undefined) {
  if (cardId == null) throw new Error("invalid card id");
  const [showBackText, setShowBackText] = useState(true);
  const state = useCardViewState(cardId);
  const at = useSnapshotTime(cardId, state?.fsrs ?? null);
  const memory = getMemoryState(state?.fsrs ?? null, at);
  return state === undefined
    ? undefined
    : { ...state, cardId, memory, showBackText, toggleSide: () => toggleCardSide(setShowBackText) };
}
