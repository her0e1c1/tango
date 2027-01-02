/**
 * @file Verifies the "BackText" contract with automated examples.
 * The examples make the expected behavior concrete with cases such as "preserves plain text and
 * click behavior", "preserves code and math rendering".
 */

import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { BackText } from "./BackText";

describe("BackText", () => {
  it("preserves plain text and click behavior", () => {
    // Given: Prepare `onClick`, `content` and any shared test state below.
    const onClick = vi.fn();
    render(<BackText text="plain text abcdefghijklmnopqrstuvwxyz" onClick={onClick} />);
    const content = screen.getByText(/plain text/);
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(content);
    // Then: Verify the expected result in the assertions below.
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("follows a link without the click action of the answer", () => {
    // Given: An answer with an in-page link and ordinary text has a click action.
    const onClick = vi.fn();
    render(<BackText text={"[Reference](#reference)\n\nOrdinary text"} category="math" onClick={onClick} />);
    // When: The link is clicked.
    fireEvent.click(screen.getByRole("link", { name: "Reference" }));
    // Then: The click action does not run.
    expect(onClick).not.toHaveBeenCalled();
    // When: The ordinary text is clicked.
    fireEvent.click(screen.getByText("Ordinary text"));
    // Then: The click action runs once.
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("keeps selected text without the click action of the answer [PLAYWRIGHT-CARD-VIEW-49]", () => {
    // Given: The text of an answer with a click action is selected.
    const onClick = vi.fn();
    render(<BackText text="Selectable answer" onClick={onClick} />);
    const text = screen.getByText("Selectable answer");
    window.getSelection()?.selectAllChildren(text);
    // When: The click that ends the selection arrives.
    fireEvent.click(text);
    // Then: The click action does not run.
    expect(onClick).not.toHaveBeenCalled();
    // When: The text is clicked without a selection.
    window.getSelection()?.removeAllRanges();
    fireEvent.click(text);
    // Then: The click action runs once.
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("preserves code and math rendering", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    const { unmount } = render(<BackText text="const value = 1" category="typescript" code />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText(/value =/)).toHaveTextContent("const value = 1");
    // When: Exercise `unmount` with the prepared inputs.
    unmount();
    render(<BackText text="$x^2$" category="math" />);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("x^2")).toBeDefined();
  });
});
