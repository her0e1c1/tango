/** @file Verifies shared content through rendered copy and user interaction. */

import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";

import { Description, Style } from ".";

describe("shared content hierarchy", () => {
  it("renders descriptions and reports styled text clicks", () => {
    // Given: Prepare `onClick` and any shared test state below.
    const onClick = vi.fn();
    render(
      <>
        <Description>Description text</Description>
        <Style onClick={onClick}>Styled text</Style>
      </>
    );

    expect(screen.getByText("Description text")).toBeVisible();
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByText("Styled text"));
    // Then: Verify the expected result in the assertions below.
    expect(onClick).toHaveBeenCalledOnce();
  });
});
