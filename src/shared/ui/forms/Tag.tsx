/**
 * @file Defines the reusable Tag component in the shared form library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

import { tagClassName } from "../content";

/**
 * Renders the Tag user interface.
 * Displays a tag-shaped checkbox with selection styles and forwards its change and blur handlers.
 */
export const Tag: React.FC<{
  label: string;
  checked?: boolean;
  value?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}> = ({ label, checked, value, onChange, onBlur }) => (
  <label className="inline-block min-w-0 max-w-full">
    <input
      readOnly
      type="checkbox"
      className="peer sr-only"
      checked={checked}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
    />
    <span
      className={cx(
        tagClassName({ interactive: true }),
        "select-none justify-center align-middle min-w-0 max-w-full whitespace-normal break-all",
        "before:mr-2 before:size-2 before:shrink-0 before:rounded-pill before:bg-ink-muted before:content-['']",
        "peer-checked:border-accent-primary peer-checked:bg-accent-primary/10 peer-checked:text-accent-primary",
        "peer-checked:before:bg-accent-primary peer-checked:before:ring-2 peer-checked:before:ring-accent-primary/20",
        // Forced colors remove the accent colors, so only a selected tag shows its dot.
        "forced-colors:peer-checked:before:bg-[CanvasText]",
        "peer-focus-visible:outline-hidden peer-focus-visible:ring-2 peer-focus-visible:ring-focus",
        // A disabled ancestor fieldset disables this input, so the disabled style needs no `disabled` prop.
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
      )}
    >
      <span className="min-w-0 break-all">{label}</span>
    </span>
  </label>
);
