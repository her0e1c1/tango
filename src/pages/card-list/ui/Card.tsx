/**
 * @file Defines the Card List Page's row presentation component.
 * The component renders props and reports user intent through callbacks while data access stays
 * outside the view.
 */

import cx from "classnames";
import type * as React from "react";
import { useTranslation } from "react-i18next";

import type { CardId } from "@/entities/card";
import { TagLabel } from "@/shared/ui/content";

import { CardActionsMenu } from "./CardActionsMenu";
import { getCardLabel } from "./getCardLabel";

interface CardItem {
  id: CardId;
  frontText: string;
  tags: string[];
}

export interface CardActionsProps {
  disabled?: boolean;
  onDelete?: (id: CardId) => void;
  onCopyAnswer?: (id: CardId) => void;
  goToEdit?: (id: CardId) => void;
  goToView?: (id: CardId) => void;
}

interface CardRowMenuProps {
  menuOpen?: boolean;
  onToggleMenu?: (id: CardId) => void;
  onCloseMenu?: () => void;
}

export interface CardProps extends CardActionsProps, CardRowMenuProps {
  card: CardItem;
  viewRef?: React.Ref<HTMLButtonElement>;
}

export const Card: React.FC<CardProps> = ({ viewRef, ...props }) => {
  const { t } = useTranslation();
  const { id, tags } = props.card;
  const label = getCardLabel(props.card.frontText);
  const disabled = Boolean(props.disabled);
  /**
   * Wraps an optional action so it receives the current item's identifier when invoked.
   * Presentation markup can pass a parameterless callback while domain actions still receive the
   * item they should change.
   */
  const withId = (action?: (id: CardId) => void) => () => {
    if (!disabled) action?.(id);
  };
  return (
    <article
      aria-busy={disabled}
      className={cx(
        "flex min-h-20 items-center gap-2 border-b border-border px-3 py-2 transition-colors duration-fast ease-calm first:rounded-t-surface last:rounded-b-surface last:border-b-0 sm:gap-3 sm:px-4",
        disabled ? "bg-surface-muted" : "bg-surface",
        !disabled && "hover:bg-surface-muted"
      )}
    >
      <div className="relative flex min-h-touch min-w-0 flex-1 flex-col justify-center rounded-control">
        <button
          ref={viewRef}
          type="button"
          disabled={disabled}
          aria-label={t("cardList.card.view", { cardText: label })}
          className="absolute inset-0 z-10 rounded-control text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed"
          onClick={(event) => {
            if (disabled) return;
            // Pointer activation does not focus buttons in every browser; preserve this exact opener.
            event.currentTarget.focus({ preventScroll: true });
            props.goToView?.(id);
          }}
        />
        <span className="line-clamp-2 w-full break-words px-1 text-body font-semibold text-ink">
          {props.card.frontText}
        </span>
        <div className="@container mt-1 w-full min-w-0 text-caption text-ink-muted">
          {tags.length > 0 && (
            <fieldset
              aria-label={t("cardList.card.tags", { tags: tags.join(", ") })}
              className="m-0 min-w-0 border-0 p-0"
            >
              {tags.length > 1 && <span className="block truncate @min-[10rem]:hidden">{tags.join(", ")}</span>}
              <div
                className={cx(
                  "grid w-fit max-w-full grid-flow-col items-center gap-1",
                  tags.length > 1 && "@max-[10rem]:hidden"
                )}
              >
                {tags.slice(0, 4).map((tag, index) => (
                  <TagLabel key={tag} label={tag} className={index >= 2 ? "@max-xs:hidden" : ""} />
                ))}
                {tags.length > 2 && <span className="@xs:hidden">+{tags.length - 2}</span>}
                {tags.length > 4 && <span className="@max-xs:hidden">+{tags.length - 4}</span>}
              </div>
            </fieldset>
          )}
        </div>
      </div>
      <div className="shrink-0">
        <CardActionsMenu
          cardText={label}
          open={Boolean(props.menuOpen)}
          disabled={disabled}
          onToggle={withId(props.onToggleMenu)}
          onClose={() => props.onCloseMenu?.()}
          onEdit={withId(props.goToEdit)}
          onCopyAnswer={withId(props.onCopyAnswer)}
          onDelete={withId(props.onDelete)}
        />
      </div>
    </article>
  );
};
