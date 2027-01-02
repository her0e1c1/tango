/**
 * @file Defines the reusable Title component in the shared content library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import type * as React from "react";

/**
 * Renders the Title user interface.
 * Displays prominent title content. Each paragraph takes its direction from its own text, such as Arabic.
 */
export const Title: React.FC<{ children: React.ReactNode }> = (props) => (
  <div className="mr-2 inline-block min-w-0 whitespace-pre-wrap break-words [unicode-bidi:plaintext] text-title font-bold text-ink">
    {props.children}
  </div>
);
