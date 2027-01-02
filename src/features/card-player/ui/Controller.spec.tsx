import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Controller } from "./Controller";

describe("PLAYWRIGHT-DECK-VIEW-13 PLAYWRIGHT-DECK-VIEW-14 Controller", () => {
  it("delegates autoplay toggles", () => {
    // Given: Prepare `onToggleAutoPlay` and any shared test state below.
    const onToggleAutoPlay = vi.fn();
    render(<Controller autoPlay={false} onToggleAutoPlay={onToggleAutoPlay} />);

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    // Then: Verify the expected result in the assertions below.
    expect(onToggleAutoPlay).toHaveBeenCalledOnce();
  });

  it("reflects the controlled autoplay value", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    const { rerender } = render(<Controller autoPlay={false} />);

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Play" })).toHaveAttribute("type", "button");

    // When: Exercise `rerender` with the prepared inputs.
    rerender(<Controller autoPlay />);

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("supports native keyboard activation", async () => {
    // Given: Prepare `user`, `onToggleAutoPlay` and any shared test state below.
    const user = userEvent.setup();
    const onToggleAutoPlay = vi.fn();
    render(<Controller autoPlay={false} onToggleAutoPlay={onToggleAutoPlay} />);

    screen.getByRole("button", { name: "Play" }).focus();
    // When: Exercise `user.keyboard` with the prepared inputs.
    await user.keyboard("{Enter}");

    // Then: Verify the expected result in the assertions below.
    expect(onToggleAutoPlay).toHaveBeenCalledOnce();
  });

  it("delegates manual index changes", () => {
    // Given: Prepare `onChange` and any shared test state below.
    const onChange = vi.fn();
    render(<Controller onChange={onChange} index={0} numberOfCards={5} />);

    // When: Exercise `fireEvent.change` with the prepared inputs.
    fireEvent.change(screen.getByRole("slider"), { target: { value: 3 } });

    // Then: Verify the expected result in the assertions below.
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("PLAYWRIGHT-DECK-LIST-102 groups the digits of the position in a large deck", () => {
    // Given: The thousandth of 1,500 cards.
    // When: The controller is shown.
    render(<Controller index={999} numberOfCards={1500} />);

    // Then: The visible and the spoken position use the same number format.
    expect(screen.getByText("1,000 / 1,500")).toBeInTheDocument();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "1,000 of 1,500");
  });

  it("PLAYWRIGHT-STUDY-SESSION-62 keeps the slider focusable but ignores changes while disabled", () => {
    // Given: A disabled controller on the first of five cards.
    const onChange = vi.fn();
    render(<Controller disabled onChange={onChange} index={0} numberOfCards={5} />);
    const slider = screen.getByRole("slider");

    // When: The slider is focused and moved.
    slider.focus();
    fireEvent.change(slider, { target: { value: 3 } });

    // Then: It keeps focus and its position, reports itself as disabled, and requests no move.
    expect(slider).toHaveFocus();
    expect(slider).toHaveValue("0");
    expect(slider).toHaveAttribute("aria-disabled", "true");
    expect(onChange).not.toHaveBeenCalled();
  });
});
