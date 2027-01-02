import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { createMemoryRouter, Link, RouterProvider, useNavigate } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { useNavigationGuard } from "./navigationGuard";

const GuardedRoute = () => {
  const navigate = useNavigate();
  const [isDirty, setDirty] = React.useState(false);
  const guard = useNavigationGuard(isDirty);

  return (
    <>
      <button type="button" onClick={() => setDirty(true)}>
        Edit
      </button>
      <button type="button" onClick={() => setDirty(false)}>
        Reset
      </button>
      <Link to="/next">Leave</Link>
      <button
        type="button"
        onClick={() => void guard.allowNavigation({ historyAction: "PUSH", to: "/next" }, () => navigate("/next"))}
      >
        Save successfully
      </button>
      <button
        type="button"
        onClick={() => {
          void guard.allowNavigation({ historyAction: "PUSH", to: "/next" }, () => undefined);
          void navigate("/unrelated");
        }}
      >
        No-op then unrelated
      </button>
      <button
        type="button"
        onClick={() => {
          void guard.allowNavigation({ historyAction: "PUSH", to: "/next" }, () => new Promise(() => undefined));
          void navigate(-1);
        }}
      >
        Pending save then Back
      </button>
      {guard.element}
    </>
  );
};

const renderGuard = () => {
  const router = createMemoryRouter(
    [
      { path: "/form", element: <GuardedRoute /> },
      { path: "/previous", element: <h1>Previous page</h1> },
      { path: "/next", element: <h1>Next page</h1> },
      { path: "/unrelated", element: <h1>Unrelated page</h1> },
    ],
    { initialEntries: ["/previous", "/form"], initialIndex: 1 }
  );
  return render(<RouterProvider router={router} />);
};

describe("PLAYWRIGHT-DECK-EDIT-06 PLAYWRIGHT-DECK-EDIT-07 PLAYWRIGHT-CARD-EDIT-03 PLAYWRIGHT-CARD-CREATE-08 useNavigationGuard", () => {
  it("allows clean navigation and intentional successful navigation", async () => {
    // Given: Prepare `view` and any shared test state below.
    const view = renderGuard();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("link", { name: "Leave" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { name: "Next page" })).toBeVisible();
    // When: Exercise `view.unmount` with the prepared inputs.
    view.unmount();

    renderGuard();
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Save successfully" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { name: "Next page" })).toBeVisible();
  });

  it("keeps dirty input in place or resumes the exact blocked navigation", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderGuard();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const leave = screen.getByRole("link", { name: "Leave" });
    await userEvent.click(leave);

    const dialog = screen.getByRole("alertdialog", { name: "Discard unsaved changes?" });
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: "Keep editing" })).toHaveFocus();
    // When: Exercise `userEvent.keyboard` with the prepared inputs.
    await userEvent.keyboard("{Escape}");
    // Then: Verify the expected result in the assertions below.
    expect(dialog).not.toBeInTheDocument();
    expect(leave).toHaveFocus();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(leave);
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { name: "Next page" })).toBeVisible();
  });

  it("clears a synchronous no-op before a same-turn unrelated navigation", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderGuard();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "No-op then unrelated" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Unrelated page" })).not.toBeInTheDocument();
  });

  it("resets a blocked state and prioritizes allowed navigation over an unanswered prompt", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderGuard();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Pending save then Back" }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeVisible();

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Save successfully" }));
    // Then: Verify the expected result in the assertions below.
    expect(await screen.findByRole("heading", { name: "Next page" })).toBeVisible();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Previous page" })).not.toBeInTheDocument();
  });

  it("does not spend a pending save bypass on an unrelated Back navigation", async () => {
    // Given: Use this case's inputs and any shared test setup.
    renderGuard();
    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Pending save then Back" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Previous page" })).not.toBeInTheDocument();
  });

  it("requests browser-native confirmation only while dirty", async () => {
    // Given: Prepare `addListener`, `removeListener`, `view` and any shared test state below.
    const addListener = vi.spyOn(window, "addEventListener");
    const removeListener = vi.spyOn(window, "removeEventListener");
    const view = renderGuard();
    const cleanEvent = new Event("beforeunload", { cancelable: true });
    fireEvent(window, cleanEvent);
    expect(cleanEvent.defaultPrevented).toBe(false);
    expect(addListener.mock.calls.some(([type]) => type === "beforeunload")).toBe(false);

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const dirtyEvent = new Event("beforeunload", { cancelable: true });
    fireEvent(window, dirtyEvent);
    // Then: Verify the expected result in the assertions below.
    expect(dirtyEvent.defaultPrevented).toBe(true);
    expect(addListener.mock.calls.some(([type]) => type === "beforeunload")).toBe(true);

    // When: Exercise `userEvent.click` with the prepared inputs.
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    // Then: Verify the expected result in the assertions below.
    expect(removeListener.mock.calls.some(([type]) => type === "beforeunload")).toBe(true);
    view.unmount();
    addListener.mockRestore();
    removeListener.mockRestore();
  });
});

describe("PLAYWRIGHT-CARD-CREATE-09 navigation during a save", () => {
  it("lets the user leave before saving finishes and stays there when the save succeeds", async () => {
    // Given: A page guards navigation while its save is pending and moves on by itself once the save succeeds.
    const SavedContext = React.createContext(false);
    const SavingRoute = () => {
      const saved = React.useContext(SavedContext);
      const navigate = useNavigate();
      const guard = useNavigationGuard(true, { description: "The save continues after you leave." });
      React.useEffect(() => {
        if (saved) void guard.allowNavigation({ historyAction: "PUSH", to: "/saved" }, () => navigate("/saved"));
      }, [guard, navigate, saved]);
      return (
        <>
          <Link to="/next">Leave</Link>
          {guard.element}
        </>
      );
    };
    const router = createMemoryRouter(
      [
        { path: "/form", element: <SavingRoute /> },
        { path: "/next", element: <h1>Next page</h1> },
        { path: "/saved", element: <h1>Saved page</h1> },
      ],
      { initialEntries: ["/form"] }
    );
    const view = render(
      <SavedContext value={false}>
        <RouterProvider router={router} />
      </SavedContext>
    );
    // When: The user leaves during the save.
    await userEvent.click(screen.getByRole("link", { name: "Leave" }));
    // Then: The confirmation explains the save and offers leaving right away.
    expect(screen.getByText("The save continues after you leave.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Discard changes" })).toBeEnabled();
    // When: The user confirms leaving.
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    // Then: The requested page opens without waiting for the save.
    expect(await screen.findByRole("heading", { name: "Next page" })).toBeVisible();
    // When: The save succeeds afterwards.
    view.rerender(
      <SavedContext value={true}>
        <RouterProvider router={router} />
      </SavedContext>
    );
    // Then: The user stays on the page they chose.
    expect(screen.getByRole("heading", { name: "Next page" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Saved page" })).not.toBeInTheDocument();
  });
});
