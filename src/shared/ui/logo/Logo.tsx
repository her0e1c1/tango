/**
 * @file Defines the reusable Logo component in the shared content library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import type * as React from "react";

import { useButtonInteraction } from "../button-interaction";

// Respect Vite's deployment base so public assets stay inside the GitHub Pages subpath.
const publicAssetUrl = (filename: string) => `${import.meta.env.BASE_URL}${filename}`;

/**
 * Renders the Logo user interface.
 * Shows the full Tango wordmark and makes it keyboard-accessible when an onClick handler is
 * supplied.
 */
export const Logo: React.FC<{ onClick?: () => void; className?: string }> = (props) => {
  const clickInteraction = useButtonInteraction<HTMLDivElement>(props.onClick);
  return (
    <div {...clickInteraction} className={cx("inline-flex items-center", props.className)}>
      <img
        src={publicAssetUrl("tango-logo.svg")}
        alt=""
        aria-hidden="true"
        width={108}
        height={32}
        className="h-8 w-[108px] dark:hidden"
      />
      <img
        src={publicAssetUrl("tango-logo-dark.svg")}
        alt=""
        aria-hidden="true"
        width={108}
        height={32}
        className="hidden h-8 w-[108px] dark:block"
      />
      <span className="sr-only">tango</span>
    </div>
  );
};
