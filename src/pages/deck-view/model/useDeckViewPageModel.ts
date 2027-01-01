import { useNavigate } from "react-router-dom";
import { useStore } from "zustand";
import { useAuth } from "@/entities/auth";
import type { Deck } from "@/entities/deck";
import {
  toggleShowEditLink,
  toggleViewMode,
  toggleShowViewMode,
  toggleShowBack,
  toggleShowHelp,
  toggleShowCardDetails,
  toggleShowPlaybackControls,
  toggleShowSwipeButtonList,
} from "@/entities/preference";
import { updateDeckFilterDraft, useDeckFilterDraft } from "@/features/deck-filter";
import { useResetStoreOnMount } from "@/shared/lib/useResetStoreOnMount";
import { routes } from "@/shared/router";
import { flipCard } from "./actions/flipCard";
import { moveCard } from "./actions/moveCard";
import { changeIndex } from "./actions/changeIndex";
import { openHelp } from "./actions/openHelp";
import { closeHelp } from "./actions/closeHelp";
import { toggleAutoPlay } from "./actions/toggleAutoPlay";
import { useDeckViewAutoPlay } from "./actions/useDeckViewAutoPlay";
import { useDeckViewShortcuts } from "./actions/useDeckViewShortcuts";
import { useDeckViewQuery } from "./queries/useDeckViewQuery";
import { deckViewStore } from "./store";

export function useDeckViewPageModel(deck: Deck) {
  const navigate = useNavigate();
  const { uid } = useAuth();
  const filter = useDeckFilterDraft(uid, deck, "card");
  const state = useStore(deckViewStore);
  useResetStoreOnMount(deckViewStore);
  const query = useDeckViewQuery(deck, filter.values, state.cardId, state.showBackText);
  useDeckViewAutoPlay(query.cards);
  useDeckViewShortcuts(query.cards);
  const move = (direction: -1 | 1) => {
    if (moveCard(query.cards, direction) === "boundary") void navigate(routes.deckList.to());
  };
  return {
    ...query,
    autoPlay: state.autoPlay,
    helpOpen: state.helpOpen,
    previous: () => move(-1),
    next: () => move(1),
    changeIndex: (index: number) => changeIndex(query.cards, index),
    flip: () => flipCard(query.cards),
    clearFilters: () =>
      updateDeckFilterDraft({ selectedTags: [] }, { scope: "card", uid, deckId: deck.id, draft: filter.values }),
    back: () => void navigate(routes.deckList.to()),
    openHelp,
    closeHelp,
    toggleAutoPlay,
    toggleShowEditLink,
    toggleViewMode,
    toggleShowViewMode,
    toggleShowBack,
    toggleShowHelp,
    toggleShowCardDetails,
    toggleShowPlaybackControls,
    toggleShowSwipeButtonList,
  };
}
