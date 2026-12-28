/**
 * @file Defines the reusable Tag Label component in the shared content library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

import { tagClassName } from "./tagClassName";

export interface TagLabelProps {
  className?: string;
  label: string;
}

/**
 * Renders the Tag Label user interface.
 * Displays a compact tag label.
 */
export const TagLabel: React.FC<TagLabelProps> = ({ className, label }) => (
  <span className={cx(tagClassName({ compact: true }), className)} title={label}>
    <span className="min-w-0 max-w-full truncate">{label}</span>
  </span>
);
