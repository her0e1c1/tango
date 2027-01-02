/** @file Verifies Header content and user actions through its accessible interface. */

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Header } from "./Header";

describe("Header", () => {
  it("renders the logo in the application banner", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<Header />);

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("banner")).toContainElement(screen.getByText("tango"));
  });

  it("preserves action callbacks and dark-mode payloads", () => {
    // Given: Prepare `events`, `view` and any shared test state below.
    const events: string[] = [];
    const view = render(
      <Header
        onClickLogo={() => events.push("logo")}
        onClickDarkMode={(dark) => events.push(`dark:${dark}`)}
        onClickImport={() => events.push("import")}
        onClickAccount={() => events.push("account")}
        onClickSettings={() => events.push("settings")}
      />
    );

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "tango" }));
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    fireEvent.click(screen.getByRole("button", { name: "Import decks" }));
    fireEvent.click(screen.getByRole("button", { name: "Open account" }));
    fireEvent.click(screen.getByRole("button", { name: "Open settings" }));

    // Then: Verify the expected result in the assertions below.
    expect(events).toEqual(["logo", "dark:true", "import", "account", "settings"]);

    // When: Exercise `view.rerender` with the prepared inputs.
    view.rerender(<Header dark onClickDarkMode={(dark) => events.push(`dark:${dark}`)} />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));

    // Then: Verify the expected result in the assertions below.
    expect(events).toEqual(["logo", "dark:true", "import", "account", "settings", "dark:false"]);
  });

  it("uses prepared localized labels without changing action behavior", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <Header
        labels={{
          switchToDarkMode: "ダークモードに切り替え",
          importDecks: "デッキをインポート",
          openAccount: "アカウントを開く",
          openSettings: "設定を開く",
        }}
      />
    );

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "ダークモードに切り替え" })).toBeVisible();
    expect(screen.getByRole("button", { name: "デッキをインポート" })).toBeVisible();
    expect(screen.getByRole("button", { name: "アカウントを開く" })).toBeVisible();
    expect(screen.getByRole("button", { name: "設定を開く" })).toBeVisible();
  });

  describe("PLAYWRIGHT-SHARED-67 when the width switches between the actions and the menu", () => {
    // jsdom has no layout: the test reports the resize, and a control counts as hidden unless it is given a box.
    let reportResize = () => {};
    beforeEach(() => {
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            reportResize = () => act(callback);
          }
          observe = vi.fn();
          disconnect = vi.fn();
        }
      );
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("focuses the Menu button in place of a hidden action", () => {
      // Given: An action of the wide header has the focus.
      render(<Header />);
      act(() => screen.getByRole("button", { name: "Open settings" }).focus());

      // When: The actions are hidden.
      reportResize();

      // Then: The Menu button that now holds the action has the focus.
      expect(screen.getByRole("button", { name: "Menu" })).toHaveFocus();
    });

    it.each([
      ["Open settings", "Open settings"],
      ["Close menu", "Import decks"],
    ])("focuses the matching or the first action in place of the hidden menu item %s", async (item, action) => {
      // Given: A menu item has the focus.
      render(<Header />);
      await userEvent.click(screen.getByRole("button", { name: "Menu" }));
      act(() => screen.getByRole("menuitem", { name: item }).focus());

      // When: The menu is hidden.
      reportResize();

      // Then: The action has the focus and the menu is closed.
      expect(screen.getByRole("button", { name: action })).toHaveFocus();
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    });

    it("leaves the focus on an action that stays visible", () => {
      // Given: A visible action has the focus.
      render(<Header />);
      const action = screen.getByRole("button", { name: "Open settings" });
      vi.spyOn(action, "getClientRects").mockReturnValue([new DOMRect()] as unknown as DOMRectList);
      act(() => action.focus());

      // When: The header is resized on the same side of the breakpoint.
      reportResize();

      // Then: The action keeps the focus.
      expect(action).toHaveFocus();
    });
  });
});
