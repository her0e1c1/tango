/**
 * @file Defines the reusable Button component.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";
import { useTranslation } from "react-i18next";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "destructive";
type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = {
  title?: string;
  keyShortcuts?: string;
  type?: "button" | "submit";
  className?: string;
  disabled?: boolean;
  /** Blocks the action like `disabled`, but keeps the button focusable so that keyboard focus is not lost. */
  "aria-disabled"?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: React.ReactNode;
  onClick?: () => void;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-accent-primary text-ink-inverse hover:opacity-90",
  secondary: "bg-accent-secondary text-ink-inverse hover:opacity-90",
  quiet: "border border-border bg-transparent text-ink hover:bg-surface-muted",
  destructive: "bg-danger text-ink-inverse hover:opacity-90",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-touch min-w-touch px-3 py-1 font-semibold text-caption",
  md: "min-h-touch min-w-touch px-4 py-2 font-bold text-body",
  lg: "min-h-touch min-w-touch px-6 py-3 font-bold text-lg",
};

const resolveVariant = (props: ButtonProps): ButtonVariant => props.variant ?? "secondary";
const resolveSize = (props: ButtonProps): ButtonSize => props.size ?? "md";

/**
 * Renders the Button user interface.
 * Renders child content with the requested variant and size while announcing and disabling
 * loading work.
 */
export const Button: React.FC<ButtonProps> = (props) => {
  const { t } = useTranslation();
  const variant = resolveVariant(props);
  const size = resolveSize(props);
  const inactive = props.disabled || props.loading;
  const loadingAnnouncement =
    typeof props.children === "string" || typeof props.children === "number"
      ? t("button.loadingWithLabel", { label: String(props.children) })
      : t("button.loading");

  return (
    <>
      <button
        type={props.type ?? "button"}
        title={props.title}
        aria-keyshortcuts={props.keyShortcuts}
        className={cx(
          "inline-flex items-center justify-center gap-2 rounded-control transition-opacity duration-fast ease-calm disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
          // Forced colors remove the fill that shapes most variants, so only a border shows where the button is.
          "forced-colors:border",
          variantClasses[variant],
          sizeClasses[size],
          props.className
        )}
        disabled={inactive}
        aria-disabled={props["aria-disabled"]}
        aria-busy={props.loading || undefined}
        onClick={!inactive && !props["aria-disabled"] ? props.onClick : undefined}
      >
        {props.loading ? (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : null}
        {props.children}
      </button>
      {props.loading ? (
        <span role="status" aria-live="polite" className="sr-only">
          {loadingAnnouncement}
        </span>
      ) : null}
    </>
  );
};
