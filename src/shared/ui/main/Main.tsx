/**
 * @file Defines the reusable Main component.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import type * as React from "react";

/**
 * Renders the Main user interface.
 * Constrains primary page content to the shared reading width and applies consistent horizontal
 * and vertical spacing. Insets outside the centered column, as in the header, keep both aligned beside a notch.
 */
export const Main: React.FC<{ children?: React.ReactNode }> = (props) => (
  <div className="flex w-full flex-1 flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
    <div className="mx-auto flex w-full max-w-content flex-1 flex-col gap-section-gap bg-canvas px-shell-gutter py-section-gap text-ink">
      {props.children}
    </div>
  </div>
);
