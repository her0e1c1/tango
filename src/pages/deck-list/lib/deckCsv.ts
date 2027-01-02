import type { Card } from "@/entities/card";
import type { Deck } from "@/entities/deck";

import * as Papa from "papaparse";

import { downloadTextFile } from "@/shared/files";

const CSV_MIME_TYPE = "text/plain;charset=utf-8";

// Takes about 40 ms with 1 KiB Cards at a 4x CPU slowdown, short of the 50 ms that make a tap feel late.
const CARDS_PER_TASK = 5000;

const cardToCsvRow = (card: Card): string[] => [card.frontText, card.backText, card.tags.join(","), card.uniqueKey];

/** Saves the given Cards. Later changes replace Card objects, so the file keeps the state at the call. */
export const downloadDeckCsv = async (deck: Deck, cards: readonly Card[]): Promise<void> => {
  const parts: string[] = [];
  for (let start = 0; start < cards.length; start += CARDS_PER_TASK) {
    // The pause between two parts lets the browser handle taps and keys.
    if (start > 0) await new Promise((resolve) => setTimeout(resolve));
    const rows = cards.slice(start, start + CARDS_PER_TASK).map(cardToCsvRow);
    parts.push(Papa.unparse(rows, { escapeFormulae: true }));
  }
  const csv = parts.join("\r\n");
  const fileName = deck.name.endsWith(".csv") ? deck.name : `${deck.name}.csv`;
  downloadTextFile(csv, fileName, CSV_MIME_TYPE);
};
