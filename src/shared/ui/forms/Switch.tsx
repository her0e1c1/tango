/**
 * @file Defines the reusable Switch component in the shared form library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

/**
 * Renders the Switch user interface.
 * Renders an accessible checkbox switch whose checked state, disabled state, and change handler
 * come from its owner.
 */
export const Switch: React.FC<{
  id?: string;
  checked?: boolean;
  disabled?: boolean;
  name?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  ref?: React.Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-describedby"?: string;
}> = ({
  id,
  checked,
  disabled,
  name,
  onChange,
  onBlur,
  ref,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
}) => (
  <label className="inline-flex min-h-touch min-w-touch items-center justify-center">
    <input
      ref={ref}
      id={id}
      name={name}
      checked={checked}
      onChange={onChange}
      onBlur={onBlur}
      type="checkbox"
      className="sr-only peer"
      disabled={disabled}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
    />
    <span
      className={cx(
        "flex shrink-0 items-center rounded-pill border border-control-edge bg-surface-muted p-1",
        "transition-colors duration-normal ease-calm",
        "peer-focus-visible:outline-hidden peer-focus-visible:ring-2 peer-focus-visible:ring-focus",
        "peer-checked:border-accent-secondary peer-checked:bg-accent-secondary",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        "w-10 h-6",
        "after:w-5 after:h-5",
        "peer-checked:after:translate-x-3",
        "after:rounded-full after:bg-ink-muted after:shadow-surface peer-checked:after:bg-surface-elevated",
        "after:transition after:duration-normal after:ease-calm",
        // Forced colors remove the thumb's fill, and its position is then the only sign of the state.
        "forced-colors:after:bg-[CanvasText] forced-colors:peer-checked:after:bg-[CanvasText]"
      )}
    />
  </label>
);
