import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";

import { deckImportStore, type DeckImportState } from "../store";
import { getDeckImportCardPreview } from "./getDeckImportCardPreview";

const selectDeckImportView = (state: DeckImportState) => ({
  preview: state.source.kind === "selected" ? state.source.preview : undefined,
  previewError: state.source.kind === "error" ? state.source.error : undefined,
  validating: state.status === "validating",
  pending: state.status === "importing",
});

// The card preview follows the Display format currently chosen for the new Deck.
export function useDeckImportState(uid: string | undefined, deckCategory: string) {
  const view = useStore(
    deckImportStore,
    // A running import keeps another account's selection in the store until its writes settle, so hide it here.
    useShallow((state) =>
      selectDeckImportView(state.ownerUid === uid ? state : { ...state, source: { kind: "empty" } })
    )
  );
  const preview = view.preview
    ? {
        ...view.preview,
        analysis: {
          ...view.preview.analysis,
          rows: view.preview.analysis.rows.map((row) => ({
            ...row,
            card: getDeckImportCardPreview(row.card, deckCategory),
          })),
        },
      }
    : undefined;
  return { ...view, preview };
}
