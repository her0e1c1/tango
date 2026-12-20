/**
 * @file Defines the shared tag class list used by form and content tags.
 */

import cx from "classnames";

export interface TagStyleOptions {
  className?: string;
  compact?: boolean;
  interactive?: boolean;
  selected?: boolean;
}

/**
 * Builds the shared CSS class list for a tag's size, selection, and interaction state.
 * Both form and content tags use this helper to stay visually consistent.
 */
export const tagClassName = ({ className, compact, interactive, selected }: TagStyleOptions) =>
  cx(
    "inline-flex max-w-full min-w-0 items-center border font-medium",
    "rounded-control",
    selected
      ? "border-accent-primary bg-accent-primary/10 text-accent-primary"
      : compact
        ? "border-transparent bg-surface-muted text-ink-muted"
        : "border-border bg-surface text-ink",
    compact ? "min-h-6 px-2 py-0.5 text-xs" : "min-h-touch min-w-touch px-3 py-2 text-sm",
    interactive &&
      "cursor-pointer transition-colors duration-fast ease-calm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
    className
  );
