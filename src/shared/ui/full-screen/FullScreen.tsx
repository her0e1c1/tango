/**
 * @file Defines the reusable Full Screen component in the shared layout library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

/**
 * Renders the Full Screen user interface.
 * Creates a viewport-sized column that clips content beyond the viewport and is the page's main landmark.
 */
export const FullScreen: React.FC<{
  className?: string;
  children?: React.ReactNode;
}> = (props) => (
  <main
    className={cx(
      "bg-canvas text-ink h-dvh min-h-dvh w-full max-w-full flex flex-col overflow-hidden",
      props.className
    )}
  >
    {props.children}
  </main>
);
