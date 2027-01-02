/**
 * @file Defines the reusable Layout component in the shared layout library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import type * as React from "react";

import { FullScreen } from "../full-screen";
import { Header, type HeaderProps } from "../header";
import { Main } from "../main";
import { Outer } from "../outer";

/**
 * Renders the Footer user interface.
 * Reserves bottom space, including the device safe area, so page content is not clipped at the
 * viewport edge.
 */
const Footer = () => <div className="shrink-0 pb-[calc(var(--spacing-section-gap)+env(safe-area-inset-bottom))]" />;
// The scroll padding is 1rem larger than the header, so that a control focused below it keeps its whole focus ring.
const fixedHeaderOffsetClass =
  "pt-[calc(var(--spacing-touch)+1rem+env(safe-area-inset-top))] scroll-pt-[calc(var(--spacing-touch)+2rem+env(safe-area-inset-top))]";

export interface LayoutProps {
  showHeader?: boolean;
  fixedHeader?: boolean;
  fullscreen?: boolean;
  children?: React.ReactNode;
  /** The part that takes the focus when nothing else has it: the scrolling shell or the content below the header. */
  takesFocus?: "shell" | "content";
  headerProps?: HeaderProps;
}

/**
 * Renders the Layout user interface.
 * Combines an optional header, the page's main content, and bottom spacing while accounting for a
 * fixed header.
 */
export const Layout: React.FC<LayoutProps> = (props) => {
  const fixedHeader = props.showHeader && (props.headerProps?.fixed ?? props.fixedHeader);
  const header = props.showHeader && (
    <Header {...(props.fixedHeader !== undefined ? { fixed: props.fixedHeader } : {})} {...props.headerProps} />
  );

  if (props.fullscreen) {
    return (
      <FullScreen {...(fixedHeader ? { className: fixedHeaderOffsetClass } : {})}>
        {header}
        {props.children}
      </FullScreen>
    );
  }
  return (
    <Outer takesFocus={props.takesFocus === "shell"} {...(fixedHeader ? { className: fixedHeaderOffsetClass } : {})}>
      {header}
      <Main takesFocus={props.takesFocus === "content"}>{props.children}</Main>
      <Footer />
    </Outer>
  );
};
