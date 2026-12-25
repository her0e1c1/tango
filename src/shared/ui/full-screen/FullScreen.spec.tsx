/** @file Verifies FullScreen keyboard reachability through its rendered output. */

import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";

import { FullScreen } from "./FullScreen";

describe("FullScreen", () => {
  it("joins the tab order only when it scrolls", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    const view = render(<FullScreen>Static fullscreen</FullScreen>);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("Static fullscreen")).not.toHaveAttribute("tabindex");

    // When: Exercise `view.rerender` with the prepared inputs.
    view.rerender(<FullScreen scroll>Scrolling fullscreen</FullScreen>);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("Scrolling fullscreen")).toHaveAttribute("tabindex", "0");
  });
});
