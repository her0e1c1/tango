/**
 * @file Defines the Card Entity's Front Text presentation component.
 * The component renders prepared Card content and reports user intent through callbacks while data
 * access stays outside the view.
 */

import cx from "classnames";
import * as React from "react";
import { useButtonInteraction } from "@/shared/ui/button-interaction";
import { MathContent, Title } from "@/shared/ui/content";

export interface FrontTextProps {
  text: string;
  viewMode?: boolean;
  ariaLabel?: string;
  category?: string;
  onClick?: () => void;
}

/**
 * Renders the Front Text user interface.
 * Displays a card's prompt content, including rich text and optional code or mathematical
 * notation.
 */
export const FrontText: React.FC<FrontTextProps> = (props) => {
  const contentId = React.useId();
  const content = props.category === "math" ? <MathContent text={props.text} /> : <Title>{props.text}</Title>;
  const buttonInteraction = useButtonInteraction<HTMLDivElement>(props.viewMode ? undefined : props.onClick);
  const clickInteraction = {
    ...buttonInteraction,
    ...(!props.viewMode && props.onClick !== undefined && props.ariaLabel !== undefined
      ? { "aria-label": props.ariaLabel, "aria-describedby": contentId }
      : {}),
  };
  return (
    <div
      id="frontText"
      className={cx(
        "mx-auto flex w-full min-w-0 max-w-content justify-center break-words py-section-gap pl-[calc(var(--spacing-study-inline)+env(safe-area-inset-left))] pr-[calc(var(--spacing-study-inline)+env(safe-area-inset-right))] text-ink",
        // Outside view mode the whole box stays a tap target in callers that give it height.
        !props.viewMode && "h-full"
      )}
      {...clickInteraction}
    >
      {/* Auto margins center a short front and collapse to zero for an overflowing one, so its first line stays
          reachable. Without a description, flex keeps the content a flex item: in a block wrapper, MathContent's
          span would add two blank line boxes (about 43px) and plain text 1.6px. The described path keeps the
          block layout its screens already use. */}
      <div id={contentId} className={cx("my-auto min-w-0", props.ariaLabel === undefined && "flex")}>
        {content}
      </div>
    </div>
  );
};
