/**
 * @file Defines the reusable Outer component.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import * as React from "react";
import { useTranslation } from "react-i18next";

// The first page that the app shows after the browser opened or reloaded it, and whether the app has left it since.
const opened = { url: "", left: false };

const focusOpenedShell = (shell: HTMLElement | null) => {
  opened.url ||= window.location.href;
  opened.left ||= window.location.href !== opened.url;
  // An opened page leaves the focus on the body, where scrolling keys do nothing because only the shell scrolls.
  // Moving between screens inside the app does not change the focus here.
  if (!opened.left && document.activeElement === document.body) shell?.focus();
};

/**
 * Renders the Outer user interface.
 * Provides the application-wide canvas, text colors, minimum height, and optional caller styling
 * around its children.
 */
export const Outer: React.FC<{ children?: React.ReactNode; className?: string }> = (props) => {
  const { t } = useTranslation();
  const shellRef = React.useRef<HTMLElement>(null);

  React.useLayoutEffect(() => focusOpenedShell(shellRef.current), []);

  return (
    <section
      ref={shellRef}
      aria-label={t("outer.applicationShell")}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: The application shell owns viewport scrolling and must be keyboard reachable.
      tabIndex={0}
      className={cx(
        // Anchor absolutely positioned descendants, such as sr-only inputs, to scroll in the shell, not the document.
        "relative",
        // The shell fills the window, so the app-wide focus ring (calm-focus.css) would be outside the window.
        "focus-visible:outline-none!",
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
