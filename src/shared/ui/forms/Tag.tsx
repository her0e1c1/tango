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
 * Displays a tag-shaped checkbox with selection styles and forwards change and blur handlers when
 * provided.
 */
export const Tag: React.FC<{
  label: string;
  checked?: boolean;
  wrap?: boolean;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  ref?: React.Ref<HTMLInputElement>;
}> = ({ label, checked, wrap, value, onChange, onBlur, ref }) => (
  <label className="inline-block min-w-0 max-w-full">
    <input
      readOnly
      type="checkbox"
      className="peer sr-only"
      checked={checked}
      ref={ref}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
    />
    <span
      className={cx(
        tagClassName({ interactive: onChange != null }),
        "select-none justify-center align-middle",
        wrap ? "min-w-0 max-w-full whitespace-normal break-all" : "whitespace-nowrap",
        "before:mr-2 before:size-2 before:shrink-0 before:rounded-pill before:bg-ink-muted before:content-['']",
        "peer-checked:border-accent-primary peer-checked:bg-accent-primary/10 peer-checked:text-accent-primary",
        "peer-checked:before:bg-accent-primary peer-checked:before:ring-2 peer-checked:before:ring-accent-primary/20",
        "peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-focus",
        // A disabled ancestor fieldset disables this input, so the disabled style needs no `disabled` prop.
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
      )}
    >
      <span className={cx("min-w-0", wrap ? "break-all" : "truncate")}>{label}</span>
    </span>
  </label>
);
