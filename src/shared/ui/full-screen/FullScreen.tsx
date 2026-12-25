/**
 * @file Defines the reusable Full Screen component in the shared layout library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

/**
 * Renders the Full Screen user interface.
 * Creates a viewport-sized wrapper whose children can be scrollable or flex-based.
 */
export const FullScreen: React.FC<{
  className?: string;
  scroll?: boolean;
  flex?: boolean;
  children?: React.ReactNode;
}> = (props) => (
  <div
    // A scrolling full-screen surface must remain keyboard reachable when it has no focusable children.
    tabIndex={props.scroll ? 0 : undefined}
    className={cx([
      "bg-canvas",
      "text-ink",
      "h-dvh",
      "min-h-dvh",
      "w-full",
      "max-w-full",
      props.flex && ["flex", "flex-col"],
      props.scroll ? ["overflow-x-hidden", "overflow-y-auto"] : "overflow-hidden",
      props.className,
    ])}
  >
    {props.children}
  </div>
);
