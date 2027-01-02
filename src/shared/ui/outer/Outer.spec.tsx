import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { getI18n } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Outer } from "./Outer";

describe("SETTINGS-04 Outer", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("updates its accessible name without remounting its content", async () => {
    // Given: Prepare `shell`, `draft` and any shared test state below.
    render(
      <Outer>
        <input aria-label="Draft" defaultValue="preserved" />
      </Outer>
    );
    const shell = screen.getByRole("region", { name: "Application shell" });
    const draft = screen.getByRole("textbox", { name: "Draft" });

    // When: Exercise `getI18n().changeLanguage` with the prepared inputs.
    await getI18n().changeLanguage("ja");

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("region", { name: "アプリケーションシェル" })).toBe(shell);
    expect(screen.getByRole("textbox", { name: "Draft" })).toBe(draft);
    expect(draft).toHaveValue("preserved");
  });

  it.each([
    { name: "takes the focus on a page just opened, so that keys scroll it", hasBeenActive: false },
    { name: "leaves the focus alone once the user has used the page", hasBeenActive: true },
  ])("PLAYWRIGHT-SHARED-66 $name", ({ hasBeenActive }) => {
    // Given: The browser tells whether the user has clicked or pressed a key since the page was opened.
    vi.stubGlobal("navigator", { userActivation: { hasBeenActive } });

    // When: The shell opens while nothing is focused.
    render(<Outer>Content</Outer>);

    // Then: Only a page that was just opened gives the shell the focus.
    expect(hasBeenActive ? document.body : screen.getByRole("region")).toHaveFocus();
  });

  it("PLAYWRIGHT-SHARED-66 leaves focus where the page placed it", () => {
    // Given: A control outside the shell is focused.
    const { rerender } = render(<button type="button">Dismiss</button>);
    const control = screen.getByRole("button", { name: "Dismiss" });
    control.focus();

    // When: The shell opens next to it.
    rerender(
      <>
        <button type="button">Dismiss</button>
        <Outer>Content</Outer>
      </>
    );

    // Then: The control keeps the focus.
    expect(screen.getByRole("button", { name: "Dismiss" })).toHaveFocus();
  });
});
