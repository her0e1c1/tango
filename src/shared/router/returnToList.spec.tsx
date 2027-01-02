import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { createBrowserRouter, RouterProvider, useNavigate } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";

import { actAsync } from "@/test/act";

import { useNavigationGuard } from "./navigationGuard";
import { openedFromList, useReturnToList } from "./returnToList";

const List = () => {
  const navigate = useNavigate();
  return (
    <>
      <h1>List</h1>
      <button type="button" onClick={() => void navigate("/form", { state: openedFromList })}>
        Open form
      </button>
    </>
  );
};

const Form = () => {
  const [dirty, setDirty] = React.useState(false);
  const guard = useNavigationGuard(dirty);
  const { intent, returnToList } = useReturnToList("/list");
  return (
    <>
      <button type="button" onClick={() => setDirty(true)}>
        Edit
      </button>
      <button type="button" onClick={() => void guard.allowNavigation(intent, returnToList)}>
        Save
      </button>
      <button type="button" onClick={() => void returnToList()}>
        Cancel
      </button>
      {guard.element}
    </>
  );
};

// A real browser history reports a step back later, unlike the memory history.
const renderAt = async (path: string) => {
  window.history.replaceState(null, "", "/before");
  const router = createBrowserRouter([
    { path: "/before", element: <h1>Before</h1> },
    { path: "/list", element: <List /> },
    { path: "/form", element: <Form /> },
  ]);
  await router.navigate(path);
  render(<RouterProvider router={router} />);
  return router;
};

describe("useReturnToList [PLAYWRIGHT-CARD-LIST-120]", () => {
  let router: Awaited<ReturnType<typeof renderAt>>;
  // The listener of an earlier router would answer the history events of the next test.
  afterEach(() => router.dispose());

  it("leaves one list entry after the changed form that the list opened is saved repeatedly", async () => {
    // Given: The list was opened from another page.
    router = await renderAt("/list");
    for (let saves = 0; saves < 2; saves++) {
      // When: Its form is opened, changed and saved.
      await userEvent.click(screen.getByRole("button", { name: "Open form" }));
      await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
      await userEvent.click(screen.getByRole("button", { name: "Save" }));
      // Then: The list shows again without a question about unsaved changes.
      expect(await screen.findByRole("heading", { name: "List" })).toBeVisible();
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    }
    // When: The browser goes back once.
    window.history.back();
    // Then: The page before the list shows.
    expect(await screen.findByRole("heading", { name: "Before" })).toBeVisible();
  });

  it("returns without a question to a list that was opened with a search in its address", async () => {
    // Given: The list's address has a search that the form does not know.
    router = await renderAt("/list?from=link");
    // When: Its form is opened, changed and saved.
    await userEvent.click(screen.getByRole("button", { name: "Open form" }));
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    // Then: The same list shows again.
    expect(await screen.findByRole("heading", { name: "List" })).toBeVisible();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("?from=link");
  });

  it("asks about unsaved changes when the step back would leave for another page than the list", async () => {
    // Given: A changed form claims to come from the list, but another page precedes it.
    router = await renderAt("/before");
    await actAsync(() => router.navigate("/form", { state: openedFromList }));
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    // When: It is saved.
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    // Then: The step back is held until the changes are discarded.
    expect(await screen.findByRole("alertdialog")).toBeVisible();
    expect(router.state.location.pathname).toBe("/form");
  });

  it("asks about unsaved changes before a cancelled form steps back to its list", async () => {
    // Given: A form that the list opened has an unsaved change.
    router = await renderAt("/list");
    await userEvent.click(screen.getByRole("button", { name: "Open form" }));
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    // When: The form is cancelled.
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    // Then: The form stays until the changes are discarded.
    await userEvent.click(await screen.findByRole("button", { name: "Discard changes" }));
    expect(await screen.findByRole("heading", { name: "List" })).toBeVisible();
  });

  it("replaces a form that was opened by its address with the list", async () => {
    // Given: The form follows another page instead of the list.
    router = await renderAt("/form");
    // When: It is saved.
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    // Then: The list shows.
    expect(await screen.findByRole("heading", { name: "List" })).toBeVisible();
    // When: The browser goes back once.
    window.history.back();
    // Then: The earlier page shows instead of the saved form.
    expect(await screen.findByRole("heading", { name: "Before" })).toBeVisible();
  });
});
