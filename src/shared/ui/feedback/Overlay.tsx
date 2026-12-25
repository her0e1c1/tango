/**
 * @file Defines the reusable Overlay component in the shared feedback library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

import { useButtonInteraction } from "../button-interaction";

/**
 * Renders the Overlay user interface.
 * Positions child content over the top edge or the center of its parent and can forward an
 * optional click action.
 */
export const Overlay: React.FC<{
  className?: string;
  position: "top" | "center";
  variant?: "surface" | "transparent";
  onClick?: () => void;
  ariaLabel?: string;
  children?: React.ReactNode;
}> = (props) => {
  const clickInteraction = useButtonInteraction<HTMLDivElement>(props.onClick);
  return (
    <div
      {...clickInteraction}
      // Overlays own their overflow, so they must remain keyboard reachable even without a click action.
      tabIndex={clickInteraction.tabIndex ?? 0}
      {...(props.onClick !== undefined && props.ariaLabel !== undefined ? { "aria-label": props.ariaLabel } : {})}
      className={cx(
        "absolute z-30 max-h-full max-w-full overflow-x-hidden overflow-y-auto rounded-control text-ink",
        props.variant !== "transparent" && "bg-surface-elevated shadow-elevated",
        props.variant !== "transparent" &&
          props.position === "center" &&
          "before:pointer-events-none before:fixed before:inset-0 before:-z-10 before:bg-canvas/70",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
        props.position === "center" && "inset-0",
        props.position === "top" && "h-10 inset-x-0 top-0",
        props.className
      )}
    >
      {props.children}
    </div>
  );
};
