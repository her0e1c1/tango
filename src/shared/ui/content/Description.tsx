/**
 * @file Defines the reusable Description component in the shared content library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import type * as React from "react";

/**
 * Renders the Description user interface.
 * Displays a compact muted label.
 */
export const Description: React.FC<{ children?: React.ReactNode }> = (props) => (
  <div className="inline-block min-w-0 break-words text-caption text-ink-muted">{props.children}</div>
);
