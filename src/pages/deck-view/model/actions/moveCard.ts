import type { Card } from "@/entities/card";
import { getDeckViewPosition } from "../queries/getDeckViewPosition";
import { deckViewStore } from "../store";
import { changeIndex } from "./changeIndex";

export function moveCard(cards: readonly Card[], direction: -1 | 1): "boundary" | undefined {
  if (cards.length === 0) return;
  const target = getDeckViewPosition(cards, deckViewStore.getState()).index + direction;
  if (cards[target] === undefined) return "boundary";
  changeIndex(cards, target);
  return undefined;
}
