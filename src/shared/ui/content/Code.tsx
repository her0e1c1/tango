/**
 * @file Defines the reusable Code component in the shared content library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import cx from "classnames";
import * as React from "react";
// highlight.js exposes this default through its ESM export map.
import hljs from "highlight.js";

import "./Code.scss";
import { Style } from "./Style";

/**
 * Renders the Highlight user interface.
 * Highlights the supplied source text with its Highlight.js language category and the selected light or
 * dark theme.
 */
const Highlight: React.FC<{ category: string; dark: boolean; text: string }> = ({ category, dark, text }) => {
  const codeRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    const code = codeRef.current;
    if (code == null) return;

    code.textContent = text;
    code.dataset.language = category;
    code.dataset.theme = dark ? "dark" : "light";
    delete code.dataset.highlighted;
    const originalClasses = new Set(code.classList);
    hljs.highlightElement(code);
    const languageClasses = [...code.classList].filter(
      (name) => name.startsWith("language-") && !originalClasses.has(name)
    );
    return () => {
      delete code.dataset.highlighted;
      code.classList.remove("hljs", ...languageClasses);
      code.textContent = text;
    };
  }, [category, dark, text]);

  return (
    <pre
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users must be able to reach horizontally scrolling code.
      tabIndex={0}
      className={cx(
        "max-w-full overflow-x-auto rounded-control border border-border bg-surface-muted p-3 text-ink dark:bg-canvas",
        category
      )}
    >
      <code ref={codeRef} className="block min-w-max" data-theme={dark ? "dark" : "light"}>
        {text}
      </code>
    </pre>
  );
};

/**
 * Renders the Code user interface.
 * Displays source text in a horizontally scrollable code block and delegates syntax coloring to
 * Highlight.
 */
export const Code: React.FC<{ text: string; category: string; dark?: boolean }> = ({
  text,
  category,
  dark = false,
}) => (
  <Style div className="max-w-full overflow-hidden">
    <Highlight category={category} dark={dark} text={text} />
  </Style>
);
