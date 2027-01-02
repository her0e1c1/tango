/** @file Verifies the standard and fullscreen application shell behavior. */

import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";

import { Layout } from "./Layout";

describe("shared app shell", () => {
  it("renders the header and content inside the application shell", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <Layout showHeader>
        <span>Standard content</span>
      </Layout>
    );
    const content = screen.getByText("Standard content");

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("tango")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Application shell" })).toContainElement(content);
    expect(screen.getByRole("main")).toContainElement(content);
    expect(screen.getByRole("main")).not.toContainElement(screen.getByRole("banner"));
  });

  it("renders the fullscreen branch outside the application shell", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <Layout fullscreen showHeader>
        <span>Fullscreen content</span>
      </Layout>
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("tango")).toBeInTheDocument();
    expect(screen.getByText("Fullscreen content")).toBeVisible();
    expect(screen.getByRole("main")).toContainElement(screen.getByText("Fullscreen content"));
    expect(screen.queryByRole("group", { name: "Application shell" })).not.toBeInTheDocument();
  });
});
