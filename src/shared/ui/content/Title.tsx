/**
 * @file Defines the reusable Title component in the shared content library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

/**
 * Renders the Title user interface.
 * Displays prominent title content.
 */
export const Title: React.FC<{ className?: string; children: React.ReactNode }> = (props) => (
  <div className={cx("mr-2 inline-block min-w-0 break-words text-title font-bold text-ink", props.className)}>
    {props.children}
  </div>
);
