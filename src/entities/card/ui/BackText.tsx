/**
 * @file Defines the Card Entity's Back Text presentation component.
 * The component renders prepared Card content and reports user intent through callbacks while data
 * access stays outside the view.
 */

import cx from "classnames";
import type * as React from "react";
import { Code, MathContent, Style } from "@/shared/ui/content";

export interface BackTextProps {
  text: string;
  category?: string;
  code?: boolean;
  dark?: boolean;
  /** Shows plain text at the front's size. Code and math keep their own sizes. */
  large?: boolean;
  onClick?: () => void;
}

/**
 * Renders the Back Text user interface.
 * Displays a card's answer content, including rich text and optional code or mathematical
 * notation.
 */
export const BackText: React.FC<BackTextProps> = (props) => (
  <Style
    div
    className="mx-auto min-h-full w-full overflow-x-hidden"
    onClick={(event) => {
      // Following a link must not also flip the card, which would remove a footnote that the link leads to.
      if (event.target instanceof Element && event.target.closest("a") !== null) return;
      // Nor must the click that ends a drag over the text, which would remove the text that it selected.
      if (window.getSelection()?.isCollapsed === false) return;
      props.onClick?.();
    }}
  >
    <div className="mx-auto min-h-full w-full max-w-content py-section-gap pl-[calc(var(--spacing-study-inline)+env(safe-area-inset-left))] pr-[calc(var(--spacing-study-inline)+env(safe-area-inset-right))]">
      {props.category === "math" ? (
        <MathContent text={props.text} />
      ) : props.code ? (
        <Code text={props.text} category={props.category ?? ""} dark={props.dark ?? false} />
      ) : (
        <pre
          className={cx(
            "whitespace-pre-wrap break-words font-sans [unicode-bidi:plaintext]",
            // The title's own line height is too tight for an answer of several lines.
            props.large ? "text-title leading-[var(--calm-leading-body)]" : "text-body"
          )}
        >
          {props.text}
        </pre>
      )}
      <div className="h-[calc(var(--spacing-section-gap)+env(safe-area-inset-bottom))]" />
    </div>
  </Style>
);
