/**
 * @file Defines the reusable Outer component.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import * as React from "react";
import { useTranslation } from "react-i18next";

/**
 * Renders the Outer user interface.
 * Provides the application-wide canvas, text colors, minimum height, and optional caller styling
 * around its children.
 */
export const Outer: React.FC<{ children?: React.ReactNode; className?: string }> = (props) => {
  const { t } = useTranslation();
  const shellRef = React.useRef<HTMLElement>(null);

  React.useLayoutEffect(() => {
    // A new page leaves the focus on the body, where scrolling keys do nothing because only this shell scrolls.
    // Focus that is already on a control stays there.
    if (document.activeElement === document.body) shellRef.current?.focus();
  }, []);

  return (
    <section
      ref={shellRef}
      aria-label={t("outer.applicationShell")}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: The application shell owns viewport scrolling and must be keyboard reachable.
      tabIndex={0}
      className={cx(
        // Anchor absolutely positioned descendants, such as sr-only inputs, to scroll in the shell, not the document.
        "relative",
        "bg-canvas",
        "text-ink",
        "cursor-default",
        // Dragging and tapping must not select controls. Text that users copy, such as an ID, opts in with select-text.
        "select-none",
        "h-dvh",
        "min-h-dvh",
        "w-full",
        "overflow-x-hidden",
        "overflow-y-auto",
        "flex",
        "flex-col",
        props.className
      )}
    >
      {props.children}
    </section>
  );
};
