/**
 * @file Composes the Card List Page's presentation.
 * Data and callbacks arrive through props, which keeps this presentation usable in Storybook.
 */

import type { TFunction } from "i18next";
import * as React from "react";
import { FiChevronDown, FiFilter, FiPlus } from "react-icons/fi";
import { useTranslation } from "react-i18next";

import type { CardId } from "@/entities/card";
import { Button } from "@/shared/ui/button";
import { RemovableTag } from "@/shared/ui/content";
import { Select } from "@/shared/ui/forms";

import { Card, type CardActionsProps } from "./Card";
import { CardAnswerPreview } from "./CardAnswerPreview";

interface CardListItem {
  id: CardId;
  frontText: string;
  tags: string[];
}

interface CardListPreviewProps {
  title: string;
  content: React.ReactNode;
  onClose: () => void;
}

interface CardListFilterState {
  selectedTags: string[];
}

type CardListEmptyReason = "no-cards" | "filter-zero" | "interval-zero";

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
  filterDisabled?: boolean;
  disabled?: boolean;
  filter?: CardListFilterState;
  filterSlot?: React.ReactNode;
  card?: CardActionsProps;
  preview?: CardListPreviewProps;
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
const CardListRows: React.FC<Pick<CardListProps, "cards" | "card" | "disabled" | "onShowCard">> = (props) => {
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
          disabled={Boolean(props.disabled || props.card?.disabled)}
          menuOpen={openMenuCardId === card.id}
          onToggleMenu={(id) => setOpenMenuCardId((value) => (value === id ? undefined : id))}
          onCloseMenu={() => setOpenMenuCardId(undefined)}
          {...(props.card?.onDelete !== undefined ? { onDelete: props.card.onDelete } : {})}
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

const CardListEmpty = ({ empty }: { empty: CardListEmptyProps }) => {
  const { t } = useTranslation();
  const copy = {
    "no-cards": { title: "cardList.empty.noCardsTitle", description: "cardList.empty.noCardsDescription" },
    "filter-zero": { title: "cardList.empty.filterZeroTitle", description: "cardList.empty.filterZeroDescription" },
    "interval-zero": {
      title: "cardList.empty.intervalZeroTitle",
      description: "cardList.empty.intervalZeroDescription",
    },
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
  const sortId = React.useId();
  const summaryRef = React.useRef<HTMLElement>(null);
  const tagRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const previewTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const sortRef = React.useRef<HTMLSelectElement>(null);
  const restorePreviewFocus = () => {
    const sort = sortRef.current;
    // A route change unmounts this list; do not move focus back into the departing Page.
    if (sort === null || !sort.isConnected) return;
    const trigger = previewTriggerRef.current;
    const target = trigger?.isConnected && !trigger.disabled ? trigger : sort;
    if (!target.disabled && !target.closest("[inert]")) target.focus({ preventScroll: true });
  };

  const handleRemoveTag = (tag: string) => {
    const currentIndex = filter.selectedTags.indexOf(tag);
    const nextSelectedTags = filter.selectedTags.filter((selectedTag) => selectedTag !== tag);

    if (nextSelectedTags.length === 0) {
      // Removing the final chip unmounts the list. Move focus to the visible Filters
      // disclosure so keyboard navigation remains unbroken on the screen.
      summaryRef.current?.focus();
    } else {
      // Move focus to a neighboring chip before removing this one so keyboard focus stays
      // visible and predictable instead of falling back to document body.
      const targetIndex = currentIndex < nextSelectedTags.length ? currentIndex : nextSelectedTags.length - 1;
      const targetTag = nextSelectedTags[targetIndex];
      const targetButton = targetTag !== undefined ? tagRefs.current.get(targetTag) : undefined;
      (targetButton ?? summaryRef.current)?.focus();
    }

    props.onRemoveTag?.(tag);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {props.preview != null && (
        <CardAnswerPreview
          title={props.preview.title}
          onClose={props.preview.onClose}
          restoreTriggerFocus={restorePreviewFocus}
        >
          {props.preview.content}
        </CardAnswerPreview>
      )}

      {/* With large text the button wraps below, so the name never shrinks to a few letters. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {/* Three lines keep a long name from pushing the list down. */}
        <h1 className="line-clamp-3 min-w-0 grow basis-48 break-words text-title font-bold text-ink">
          {props.deckName}
        </h1>
        {props.onAddCard !== undefined && (
          <button
            type="button"
            className="ml-auto inline-flex min-h-touch max-w-full items-center justify-center gap-2 rounded-control bg-accent-primary px-3 py-2 text-body font-semibold text-ink-inverse max-sm:w-full hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50"
            onClick={props.onAddCard}
            disabled={Boolean(props.disabled)}
          >
            <FiPlus aria-hidden="true" />
            {t("cardList.add")}
          </button>
        )}
      </div>

      {/* The count sits with the list controls: under a filter it counts the shown cards, not the Deck. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <label htmlFor={sortId} className="flex flex-wrap items-center gap-2 text-caption font-medium text-ink">
          {t("cardList.sort.label")}
          <Select
            ref={sortRef}
            id={sortId}
            className="w-auto max-sm:pl-3 max-sm:pr-8"
            value={props.sortOrder ?? "standard"}
            disabled={props.sortDisabled}
            onChange={(event) => props.onSortOrderChange?.(event.target.value === "newest" ? "newest" : "standard")}
            options={[
              { value: "standard", label: t("cardList.sort.standard") },
              { value: "newest", label: t("cardList.sort.newest") },
            ]}
          />
        </label>
        <p className="text-caption text-ink-muted">{t("cardList.count", { count: props.cards.length })}</p>
      </div>

      <fieldset className="contents" disabled={props.filterDisabled ?? props.disabled}>
        <div className="flex flex-col gap-2">
          <details className="group rounded-surface border border-border bg-surface shadow-surface">
            <summary
              ref={summaryRef}
              className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-3 rounded-surface px-3 font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden"
            >
              <span className="flex items-center gap-2">
                <FiFilter aria-hidden="true" className="shrink-0 text-accent-primary" />
                {t("cardList.filters.title")}
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <span className="min-w-0 truncate text-caption font-medium text-ink-muted">
                  {filterLabel(filter, t)}
                </span>
                <FiChevronDown
                  aria-hidden="true"
                  className="shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  size={16}
                />
              </span>
            </summary>
            <div className="border-t border-border p-3">{props.filterSlot}</div>
          </details>
          {filter.selectedTags.length > 0 && (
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
          )}
        </div>
      </fieldset>

      {props.cards.length > 0 ? (
        <CardListRows
          cards={props.cards}
          disabled={Boolean(props.disabled)}
          {...(props.card !== undefined ? { card: props.card } : {})}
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
