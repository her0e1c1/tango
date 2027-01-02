/**
 * @file Defines the reusable Math component in the shared content library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import "github-markdown-css/github-markdown.css";
import "katex/dist/katex.min.css";
import type * as React from "react";
import Markdown, { type Components } from "react-markdown";
import { useTranslation } from "react-i18next";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import { Style } from "./Style";

// react-markdown empties a URL whose scheme it does not allow, and following an empty href would reload the page.
const MarkdownLink: NonNullable<Components["a"]> = ({ node: _node, style, ...props }) =>
  props.href === "" ? props.children : <a {...props} style={{ ...style, textDecoration: "underline" }} />;

const MarkdownInput: NonNullable<Components["input"]> = ({ node: _node, ...props }) => {
  const { t } = useTranslation();

  return (
    <input
      {...props}
      aria-label={props["aria-label"] ?? (props.type === "checkbox" ? t("richContent.taskStatus") : undefined)}
    />
  );
};

// A list takes its direction from its text, which puts the markers of an Arabic list on the right.
const MarkdownBulletList: NonNullable<Components["ul"]> = ({ node: _node, ...props }) => <ul {...props} dir="auto" />;
const MarkdownNumberedList: NonNullable<Components["ol"]> = ({ node: _node, ...props }) => <ol {...props} dir="auto" />;

const markdownComponents = {
  a: MarkdownLink,
  input: MarkdownInput,
  ul: MarkdownBulletList,
  ol: MarkdownNumberedList,
} satisfies Components;

// KaTeX writes this color into style attributes, so a theme variable keeps mistyped math readable in both themes.
const katexOptions = { errorColor: "var(--calm-color-danger)" };

/**
 * Renders the Math Content user interface.
 * Converts the supplied Markdown text, including mathematical notation, into styled readable
 * content. A wide formula scrolls sideways in this box; overflow-y stays hidden because a last line with tall
 * math would otherwise give the box a pixel of vertical range that swallows the answer's swipes and wheel ticks.
 */
export const MathContent: React.FC<{ text: string }> = (props) => {
  const { t } = useTranslation();

  return (
    <Style div className="markdown-body max-w-full overflow-x-auto overflow-y-hidden p-1 text-ink">
      <Markdown
        components={markdownComponents}
        remarkPlugins={[remarkMath, remarkGfm]}
        remarkRehypeOptions={{
          footnoteLabel: t("richContent.footnotes"),
          footnoteBackLabel: (referenceIndex, rereferenceIndex) =>
            t("richContent.backToReference", {
              // A repeated reference needs its own name, such as 1-2.
              reference: [referenceIndex + 1, ...(rereferenceIndex > 1 ? [rereferenceIndex] : [])].join("-"),
            }),
        }}
        rehypePlugins={[[rehypeKatex, katexOptions]]}
      >
        {props.text}
      </Markdown>
    </Style>
  );
};
