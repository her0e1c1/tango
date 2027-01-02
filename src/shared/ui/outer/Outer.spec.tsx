import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { getI18n } from "react-i18next";
import { describe, expect, it } from "vitest";

import { Outer } from "./Outer";

describe("SETTINGS-04 Outer", () => {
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

  it("PLAYWRIGHT-SHARED-66 takes the focus on opening so that keys scroll it", () => {
    // Given: Nothing on the page is focused.
    expect(document.body).toHaveFocus();

    // When: The shell opens.
    render(<Outer>Content</Outer>);

    // Then: The scrolling shell is focused.
    expect(screen.getByRole("region")).toHaveFocus();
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

  it("PLAYWRIGHT-SHARED-66 leaves focus alone on screens reached inside the app", () => {
    // Given: The app has moved from the opened page to another one.
    const openedUrl = window.location.href;
    window.history.pushState(null, "", "/settings");

    // When: The shell of that screen opens, and then the one of the first page again.
    const { unmount } = render(<Outer>Settings</Outer>);
    expect(document.body).toHaveFocus();
    unmount();
    window.history.pushState(null, "", openedUrl);
    render(<Outer>Content</Outer>);

    // Then: No shell takes the focus.
    expect(document.body).toHaveFocus();
  });
});
