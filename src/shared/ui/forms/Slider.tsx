/**
 * @file Defines the reusable Slider component in the shared form library.
 * Feature screens compose this building block through props instead of duplicating presentation
 * and interaction rules.
 */

import * as React from "react";

/**
 * Renders the Slider user interface.
 * Renders a styled range control from its bounds and value and reports each value change to its
 * owner.
 */
export const Slider: React.FC<{
  id?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  name?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  ref?: React.Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-disabled"?: boolean;
  "aria-valuetext"?: string;
}> = ({
  id,
  min,
  max,
  disabled,
  name,
  value,
  onChange,
  onBlur,
  ref,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-disabled": ariaDisabled,
  "aria-valuetext": ariaValueText,
}) => {
  const valueBeforePointer = React.useRef(0);

  // A range takes the touched position at once, and the browser cancels the pointer when the touch turns out to scroll
  // the page. The input event reports the earlier value through onChange, as for any other change.
  const restoreValue = (input: HTMLInputElement) => {
    if (input.valueAsNumber === valueBeforePointer.current) return;
    input.valueAsNumber = valueBeforePointer.current;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };

  return (
    <div className="relative min-h-touch w-full">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 h-2 w-full -translate-y-1/2 rounded-pill border border-control-edge bg-surface-muted"
      />
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        disabled={disabled}
        ref={ref}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        onPointerDown={(event) => {
          valueBeforePointer.current = event.currentTarget.valueAsNumber;
        }}
        onPointerCancel={(event) => restoreValue(event.currentTarget)}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-disabled={ariaDisabled || undefined}
        aria-valuetext={ariaValueText}
        className="absolute inset-0 min-h-touch w-full appearance-none bg-transparent accent-accent-primary transition-opacity duration-fast ease-calm disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
      />
    </div>
  );
};
