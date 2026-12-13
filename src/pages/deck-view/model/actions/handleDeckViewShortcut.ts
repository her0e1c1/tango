import type { Card } from "@/entities/card";
import { getPreferences, toggleShowSwipeButtonList } from "@/entities/preference";
import { shouldIgnoreCardShortcut } from "@/features/card-player";
import { getDeckViewPosition } from "../queries/getDeckViewPosition";
import { deckViewStore } from "../store";
import { flipCard } from "./flipCard";
import { moveCard } from "./moveCard";
import { toggleAutoPlay } from "./toggleAutoPlay";

export function handleDeckViewShortcut(event: KeyboardEvent, cards: readonly Card[]): "boundary" | undefined {
  if (cards.length === 0) return;
  const state = deckViewStore.getState();
  const { showBackText } = getDeckViewPosition(cards, state);
  const reading = !showBackText && getPreferences().controls.viewMode;
  if (shouldIgnoreCardShortcut(event, { helpOpen: state.helpOpen, reading })) return;
  event.preventDefault();
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowRight":
      return moveCard(cards, event.key === "ArrowLeft" ? -1 : 1);
    case "Enter":
      flipCard(cards);
      return;
    case "b":
      toggleShowSwipeButtonList();
      return;
    case " ":
      if (getPreferences().study.cardInterval > 0) toggleAutoPlay();
  }
  return undefined;
}
