import type { ComponentProps } from "react";

import { textControlClassName } from "./textControlStyles";

type TextareaProps = Omit<ComponentProps<"textarea">, "children">;

export const Textarea = ({ className, ...props }: TextareaProps) => (
  // The text that is typed decides its direction, so Arabic starts at the right edge.
  <textarea dir="auto" {...props} className={textControlClassName("text", className)} />
);
