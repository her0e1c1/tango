/**
 * @file Composes the Card List Page's presentation.
 * Data and callbacks arrive through props, which keeps this presentation usable in Storybook.
 */

import type { TFunction } from "i18next";
import * as React from "react";
import { AiOutlineClose } from "react-icons/ai";
import { FiFilter, FiPlus, FiSearch } from "react-icons/fi";
import { useTranslation } from "react-i18next";

import type { CardId } from "@/entities/card";
import { Button } from "@/shared/ui/button";
import { RemovableTag } from "@/shared/ui/content";
import { Input, Select } from "@/shared/ui/forms";

import { Card, type CardActionsProps } from "./Card";
import { CardAnswerPreview, type CardAnswerPreviewProps } from "./CardAnswerPreview";

interface CardListItem {
  id: CardId;
  frontText: string;
  tags: string[];
}

type CardListPreviewProps = Omit<CardAnswerPreviewProps, "restoreTriggerFocus">;

interface CardListFilterState {
  selectedTags: string[];
}

type CardListEmptyReason = "no-cards" | "filter-zero" | "search-zero";

interface CardListEmptyProps {
  reason: CardListEmptyReason;
  onAddCard?: (() => void) | undefined;
  onClearFilters?: (() => void) | undefined;
}

export interface CardListProps {
  deckName: string;
  cards: CardListItem[];
  empty?: CardListEmptyProps | undefined;
  sortOrder?: "standard" | "newest";
  onSortOrderChange?: (value: "standard" | "newest") => void;
  sortDisabled?: boolean;
  searchText?: string;
  onSearchTextChange?: (value: string) => void;
  filterDisabled?: boolean;
  disabled?: boolean;
  filter?: CardListFilterState;
  filterSlot?: React.ReactNode;
  card?: CardActionsProps;
  preview?: CardListPreviewProps;
  /** The Card deleted last. Its deletion moves focus to the Card next to it. */
  deletedCardId?: CardId | undefined;
  onShowCard?: (id: CardId) => void;
  onRemoveTag?: (tag: string) => void;
  onAddCard?: () => void;
}

/**
 * Formats the filter label text shown to the user.
 * The helper keeps wording and singular or plural rules consistent across the screen.
 */
const filterLabel = (filter: CardListFilterState, t: TFunction) => {
  const labels: string[] = [];
  if (filter.selectedTags.length > 0) {
    labels.push(t("cardList.filters.tagCount", { count: filter.selectedTags.length }));
  }
  return labels.length > 0 ? labels.join(" · ") : t("cardList.filters.noFilters");
};

const emptyFilter: CardListFilterState = { selectedTags: [] };

/**
 * Composes the complete Card List Rows screen from reusable UI components.
 * All data and callbacks arrive through props, allowing the same screen to run in tests and
 * Storybook.
 */
const CardListRows: React.FC<
  Pick<CardListProps, "cards" | "card" | "disabled" | "onShowCard"> & {
    viewRefs: React.RefObject<Map<CardId, HTMLButtonElement>>;
  }
> = (props) => {
  const [openMenuCardId, setOpenMenuCardId] = React.useState<CardId>();
  // Clear a removed target without remounting surviving rows and losing keyboard focus.
  if (openMenuCardId !== undefined && !props.cards.some((card) => card.id === openMenuCardId)) {
    setOpenMenuCardId(undefined);
  }

  return (
    <div className="overflow-visible rounded-surface border border-border bg-surface shadow-surface">
      {props.cards.map((card) => (
        <Card
          key={card.id}
          card={card}
          viewRef={(element) => {
            if (element) props.viewRefs.current.set(card.id, element);
            else props.viewRefs.current.delete(card.id);
          }}
          disabled={Boolean(props.disabled || props.card?.disabled)}
          menuOpen={openMenuCardId === card.id}
          onToggleMenu={(id) => setOpenMenuCardId((value) => (value === id ? undefined : id))}
          onCloseMenu={() => setOpenMenuCardId(undefined)}
          {...(props.card?.onDelete !== undefined ? { onDelete: props.card.onDelete } : {})}
          {...(props.card?.onCopyAnswer !== undefined ? { onCopyAnswer: props.card.onCopyAnswer } : {})}
          {...(props.card?.goToEdit !== undefined ? { goToEdit: props.card.goToEdit } : {})}
          goToView={() => {
            setOpenMenuCardId(undefined);
            props.onShowCard?.(card.id);
          }}
        />
      ))}
    </div>
  );
};

const CardSearch: React.FC<{ text: string; onChange: (value: string) => void }> = ({ text, onChange }) => {
  const { t } = useTranslation();
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    // Results already follow the text, so Enter only closes the phone's keyboard that covers them.
    <form
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        inputRef.current?.blur();
      }}
    >
      <FiSearch
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
      />
      {/* The browser's own clear button has no accessible name and no keyboard access. */}
      <Input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        aria-label={t("cardList.search.label")}
        placeholder={t("cardList.search.label")}
        className="pl-10 pr-12 [&::-webkit-search-cancel-button]:hidden"
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
      {text !== "" && (
        <button
          type="button"
          aria-label={t("cardList.search.clear")}
          title={t("cardList.search.clear")}
          className="absolute right-0 top-1/2 inline-flex size-touch -translate-y-1/2 items-center justify-center rounded-control text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          onClick={() => {
            // This button disappears with the text, so keep keyboard focus in the search.
            inputRef.current?.focus();
            onChange("");
          }}
        >
          <AiOutlineClose aria-hidden="true" />
        </button>
      )}
    </form>
  );
};

const CardListEmpty = ({ empty }: { empty: CardListEmptyProps }) => {
  const { t } = useTranslation();
  const copy = {
    "no-cards": { title: "cardList.empty.noCardsTitle", description: "cardList.empty.noCardsDescription" },
    "filter-zero": { title: "cardList.empty.filterZeroTitle", description: "cardList.empty.filterZeroDescription" },
    "search-zero": { title: "cardList.empty.searchZeroTitle", description: "cardList.empty.searchZeroDescription" },
  } as const;
  return (
    <section
      aria-labelledby="card-list-empty-title"
      className="rounded-surface border border-border bg-surface p-6 text-center text-ink shadow-surface"
    >
      <h2 id="card-list-empty-title" className="text-title font-semibold text-ink">
        {t(copy[empty.reason].title)}
      </h2>
      <p className="mt-2 text-body text-ink-muted">{t(copy[empty.reason].description)}</p>
      {empty.reason === "no-cards" && empty.onAddCard ? (
        <div className="mt-4 flex justify-center">
          <Button variant="primary" onClick={empty.onAddCard}>
            {t("cardList.add")}
          </Button>
        </div>
      ) : empty.reason === "filter-zero" && empty.onClearFilters ? (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" onClick={empty.onClearFilters}>
            {t("cardList.empty.clearFilters")}
          </Button>
        </div>
      ) : null}
    </section>
  );
};

/**
 * Composes the Card List screen from reusable UI components.
 * All data and callbacks arrive through props, allowing the same screen to run in tests and
 * Storybook.
 */
export const CardList: React.FC<CardListProps> = (props) => {
  const { t } = useTranslation();
  const filter = props.filter ?? emptyFilter;
  const filterPanelId = React.useId();
  const [filterOpen, setFilterOpen] = React.useState(false);
  const filterButtonRef = React.useRef<HTMLButtonElement>(null);
  const tagRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const viewRefs = React.useRef<Map<CardId, HTMLButtonElement>>(new Map());
  const previewTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const sortRef = React.useRef<HTMLSelectElement>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const deletionNeighborRef = React.useRef<CardId>(undefined);
  const { deletedCardId } = props;

  React.useEffect(() => {
    if (deletedCardId === undefined) return;
    const neighborId = deletionNeighborRef.current;
    const neighbor = neighborId === undefined ? undefined : viewRefs.current.get(neighborId);
    (neighbor ?? headingRef.current)?.focus();
  }, [deletedCardId]);

  const requestDeletion = (id: CardId) => {
    const index = props.cards.findIndex((card) => card.id === id);
    deletionNeighborRef.current = (props.cards[index + 1] ?? props.cards[index - 1])?.id;
    props.card?.onDelete?.(id);
  };

  const restorePreviewFocus = () => {
    const sort = sortRef.current;
    // A route change unmounts this list; do not move focus back into the departing Page.
    if (sort === null || !sort.isConnected) return;
    const trigger = previewTriggerRef.current;
    const target = trigger?.isConnected && !trigger.disabled ? trigger : sort;
    if (!target.disabled && !target.closest("[inert]")) target.focus({ preventScroll: true });
  };

  const showCardInPreview = (id: CardId) => {
    // Closing returns to the row of the Card shown last, not of the one opened first.
    const row = viewRefs.current.get(id) ?? null;
    previewTriggerRef.current = row;
    row?.scrollIntoView({ block: "center" });
    props.preview?.onShowCard(id);
  };

  const handleRemoveTag = (tag: string) => {
    const currentIndex = filter.selectedTags.indexOf(tag);
    const nextSelectedTags = filter.selectedTags.filter((selectedTag) => selectedTag !== tag);

    if (nextSelectedTags.length === 0) {
      // Removing the final chip unmounts the list. Move focus to the visible Filters
      // button so keyboard navigation remains unbroken on the screen.
      filterButtonRef.current?.focus();
    } else {
      // Move focus to a neighboring chip before removing this one so keyboard focus stays
      // visible and predictable instead of falling back to document body.
      const targetIndex = currentIndex < nextSelectedTags.length ? currentIndex : nextSelectedTags.length - 1;
      const targetTag = nextSelectedTags[targetIndex];
      const targetButton = targetTag !== undefined ? tagRefs.current.get(targetTag) : undefined;
      (targetButton ?? filterButtonRef.current)?.focus();
    }

    props.onRemoveTag?.(tag);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {props.preview != null && (
        <CardAnswerPreview
          {...props.preview}
          onShowCard={showCardInPreview}
          restoreTriggerFocus={restorePreviewFocus}
        />
      )}

      <div>
        {/* Three lines keep a long name from pushing the list down. */}
        <h1 ref={headingRef} tabIndex={-1} className="line-clamp-3 break-words text-title font-bold text-ink">
          {props.deckName}
        </h1>
        <p aria-live="polite" className="mt-1 text-caption text-ink-muted">
          {t("cardList.count", { count: props.cards.length })}
        </p>
      </div>

      <CardSearch text={props.searchText ?? ""} onChange={(value) => props.onSearchTextChange?.(value)} />

      {/* With large text the controls wrap instead of shrinking. */}
      <div className="flex flex-wrap items-center gap-2">
        <Select
          ref={sortRef}
          aria-label={t("cardList.sort.label")}
          className="w-auto max-w-full max-sm:bg-position-[right_0.625rem_center] max-sm:pl-2 max-sm:pr-7"
          value={props.sortOrder ?? "standard"}
          disabled={props.sortDisabled}
          onChange={(event) => props.onSortOrderChange?.(event.target.value === "newest" ? "newest" : "standard")}
          options={[
            { value: "standard", label: t("cardList.sort.standard") },
            { value: "newest", label: t("cardList.sort.newest") },
          ]}
        />
        <button
          ref={filterButtonRef}
          type="button"
          aria-expanded={filterOpen}
          aria-controls={filterPanelId}
          className={`inline-flex min-h-touch items-center gap-2 rounded-control border px-3 py-2 text-body font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${filter.selectedTags.length > 0 ? "border-accent-primary bg-accent-primary/10 text-accent-primary" : "border-border bg-surface text-ink hover:bg-surface-muted"}`}
          onClick={() => setFilterOpen((open) => !open)}
        >
          <FiFilter aria-hidden="true" className="shrink-0 text-accent-primary" />
          <span>{t("cardList.filters.title")}</span>
          {/* The chips below show the selection; screen readers also hear it here. */}
          <span className="sr-only">{filterLabel(filter, t)}</span>
        </button>
        {props.onAddCard !== undefined && (
          <button
            type="button"
            aria-label={t("cardList.add")}
            className="ml-auto inline-flex min-h-touch items-center justify-center gap-2 rounded-control bg-accent-primary px-3 py-2 text-body font-semibold text-ink-inverse hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50 forced-colors:border"
            onClick={props.onAddCard}
            disabled={Boolean(props.disabled)}
          >
            <FiPlus aria-hidden="true" />
            {t("cardList.addShort")}
          </button>
        )}
      </div>

      <div id={filterPanelId} hidden={!filterOpen}>
        {props.filterSlot}
      </div>
      {filter.selectedTags.length > 0 && (
        <fieldset className="min-w-0" disabled={props.filterDisabled ?? props.disabled}>
          <ul
            aria-label={t("cardList.filters.selectedTags")}
            className="flex max-h-48 min-w-0 max-w-full list-none flex-wrap gap-2 overflow-y-auto px-1"
          >
            {filter.selectedTags.map((tag) => (
              <li key={tag} className="max-w-full">
                <RemovableTag
                  ref={(element) => {
                    if (element) {
                      tagRefs.current.set(tag, element);
                    } else {
                      tagRefs.current.delete(tag);
                    }
                  }}
                  label={tag}
                  onRemove={handleRemoveTag}
                />
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      {props.cards.length > 0 ? (
        <CardListRows
          viewRefs={viewRefs}
          cards={props.cards}
          disabled={Boolean(props.disabled)}
          {...(props.card !== undefined ? { card: { ...props.card, onDelete: requestDeletion } } : {})}
          {...(props.onShowCard !== undefined
            ? {
                onShowCard: (id: CardId) => {
                  previewTriggerRef.current =
                    document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
                  props.onShowCard?.(id);
                },
              }
            : {})}
        />
      ) : props.empty ? (
        <CardListEmpty empty={props.empty} />
      ) : null}
    </div>
  );
};
