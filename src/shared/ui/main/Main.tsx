/**
 * @file Defines the reusable Main component.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import * as React from "react";

/**
 * Renders the Main user interface.
 * Constrains primary page content to the shared reading width and applies consistent horizontal
 * and vertical spacing. Insets outside the centered column, as in the header, keep both aligned beside a notch.
 */
export const Main: React.FC<{
  children?: React.ReactNode;
  /** Takes the focus when nothing else has it, so that the next Tab reaches the first control of the content. */
  takesFocus?: boolean;
}> = (props) => {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const { takesFocus = false } = props;

  React.useLayoutEffect(() => {
    if (takesFocus && document.activeElement === document.body) contentRef.current?.focus({ preventScroll: true });
  }, [takesFocus]);

  return (
    <main className="flex w-full flex-1 flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <div
        ref={contentRef}
        tabIndex={-1}
        // The whole content is no control, so like the shell it shows no focus ring.
        className="mx-auto flex w-full max-w-content flex-1 flex-col gap-section-gap bg-canvas px-shell-gutter py-section-gap text-ink focus-visible:outline-none!"
      >
        {props.children}
      </div>
    </main>
  );
};
