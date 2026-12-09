import cx from "classnames";

type TextControlKind = "select" | "text";

const kindClassNames: Record<TextControlKind, string> = {
  select: "form-control form-control-select",
  text: "form-control form-control-text",
};

export const textControlClassName = (kind: TextControlKind, className?: string) => cx(kindClassNames[kind], className);
