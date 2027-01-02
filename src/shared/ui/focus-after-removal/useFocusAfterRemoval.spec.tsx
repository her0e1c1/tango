import * as React from "react";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";

import { useFocusAfterRemoval } from "./useFocusAfterRemoval";

const List = ({ names, dialogOpen = false }: { names: string[]; dialogOpen?: boolean }) => {
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const handleFocus = useFocusAfterRemoval(headingRef);
  return (
    <>
      <h1 ref={headingRef} tabIndex={-1}>
        List
      </h1>
      <section onFocus={handleFocus}>
        {names.map((name) => (
          <button key={name} type="button">
            {name}
          </button>
        ))}
      </section>
      {dialogOpen && <button type="button">Confirm</button>}
    </>
  );
};

const button = (name: string) => screen.getByRole("button", { name });

describe("useFocusAfterRemoval [PLAYWRIGHT-CARD-LIST-119]", () => {
  it.each([
    ["the next row", ["A", "B", "C"], "B", "C"],
    ["the row before the last one", ["A", "B", "C"], "C", "B"],
    ["the heading of an empty list", ["A"], "A", "List"],
  ])("moves to %s when the focused row is removed", (_, names, removed, target) => {
    // Given: A row has focus.
    const view = render(<List names={names} />);
    button(removed).focus();
    // When: That row is removed.
    view.rerender(<List names={names.filter((name) => name !== removed)} />);
    // Then: The closest control that is left has focus.
    expect(screen.getByText(target)).toHaveFocus();
  });

  it("waits for a dialog when the row that opened it is removed first", () => {
    // Given: A dialog took focus from a row.
    const view = render(<List names={["A", "B", "C"]} dialogOpen />);
    button("B").focus();
    button("Confirm").focus();
    // When: The row is removed while the dialog is open.
    view.rerender(<List names={["A", "C"]} dialogOpen />);
    // Then: The dialog keeps focus.
    expect(button("Confirm")).toHaveFocus();
    // When: The dialog closes.
    view.rerender(<List names={["A", "C"]} />);
    // Then: The next row has focus.
    expect(button("C")).toHaveFocus();
  });

  it("leaves focus alone when another row is removed", () => {
    // Given: A row had focus and the reader left the list.
    const view = render(<List names={["A", "B", "C"]} />);
    button("B").focus();
    button("B").blur();
    // When: Another row is removed.
    view.rerender(<List names={["B", "C"]} />);
    // Then: Nothing takes focus.
    expect(document.body).toHaveFocus();
  });
});
