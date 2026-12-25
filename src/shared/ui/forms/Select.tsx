import type { ComponentProps } from "react";

import { textControlClassName } from "./textControlStyles";

interface Option {
  label: string;
  value: string;
}

type SelectProps = Omit<ComponentProps<"select">, "children"> & {
  options?: Option[];
};

export const Select = ({ options = [], className, ...props }: SelectProps) => (
  <select {...props} className={textControlClassName("select", className)}>
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);
