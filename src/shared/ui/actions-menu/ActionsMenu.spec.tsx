/**
 * @file Verifies the "ActionsMenu" contract with automated examples.
 * The examples make the expected behavior concrete with cases such as "renders supplied labels and
 * runs items before returning focus", "supports wrapping arrows, Home, End, and Escape", "keeps
 * menu items out of the Tab sequence and moves Tab to the next external control".
 */

import * as React from "react";
import { act, fireEvent, render, waitFor, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";

import { ActionsMenu, type ActionsMenuItem } from "./ActionsMenu";
import { actAsync } from "@/test/act";

/**
 * Provides the items test helper used by this file.
 * Keeping this setup in one function lets each test focus on the behavior it is proving.
 */
const items = (edit = vi.fn(), remove = vi.fn()): ActionsMenuItem[] => [
  { key: "edit", label: "Edit", icon: <span aria-hidden="true">E</span>, onSelect: edit },
  { key: "delete", label: "Delete", icon: <span aria-hidden="true">D</span>, danger: true, onSelect: remove },
];

type ControlledMenuProps = Omit<React.ComponentProps<typeof ActionsMenu>, "open" | "onToggle" | "onClose">;

/**
 * Renders the test-only Controlled Menu component with controlled state or providers.
 * Individual tests reuse it to exercise realistic interactions without repeating setup code.
 */
const ControlledMenu: React.FC<ControlledMenuProps> = (props) => {
  const [open, setOpen] = React.useState(false);
  return (
    <ActionsMenu {...props} open={open} onToggle={() => setOpen((value) => !value)} onClose={() => setOpen(false)} />
  );
};

/**
 * Renders the test-only Shared Open Menus component with controlled state or providers.
 * Individual tests reuse it to exercise realistic interactions without repeating setup code.
 */
const SharedOpenMenus: React.FC = () => {
  const [openMenu, setOpenMenu] = React.useState<"first" | "second" | null>(null);
  const menu = (id: "first" | "second") => ({
    ...labels,
    groupLabel: `${id} ${labels.groupLabel}`,
    triggerLabel: `Open ${id} actions`,
    menuLabel: `${id} ${labels.menuLabel}`,
    items: items(),
    open: openMenu === id,
    onToggle: () => setOpenMenu((current) => (current === id ? null : id)),
    onClose: () => setOpenMenu(null),
  });

  return (
    <>
      <ActionsMenu {...menu("first")} />
      <ActionsMenu {...menu("second")} />
    </>
  );
};

const labels = {
  groupLabel: "Card actions for Binary search",
  triggerLabel: "Open actions for Binary search",
  menuLabel: "Actions for Binary search",
};

describe("ActionsMenu", () => {
  it("renders supplied labels and runs items before returning focus", async () => {
    // Given: Prepare `edit`, `remove`, `trigger` and any shared test state below.
    const edit = vi.fn();
    const remove = vi.fn();
    render(<ControlledMenu {...labels} items={items(edit, remove)} />);
    const trigger = screen.getByRole("button", { name: labels.triggerLabel });

    expect(screen.getByRole("group", { name: labels.groupLabel })).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(trigger);
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menu", { name: labels.menuLabel })).toBeInTheDocument();
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    // Then: Verify the expected result in the assertions below.
    expect(edit).toHaveBeenCalledOnce();
    await waitFor(() => expect(trigger).toHaveFocus());

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(trigger);
    const deleteItem = screen.getByRole("menuitem", { name: "Delete" });
    fireEvent.click(deleteItem);
    // Then: Verify the expected result in the assertions below.
    expect(remove).toHaveBeenCalledOnce();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("supports wrapping arrows, Home, End, and Escape", async () => {
    // Given: Prepare `trigger` and any shared test state below.
    render(<ControlledMenu {...labels} items={items()} />);
    const trigger = screen.getByRole("button", { name: labels.triggerLabel });
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(trigger);
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    const remove = screen.getByRole("menuitem", { name: "Delete" });

    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(edit).toHaveFocus());
    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(edit, { key: "ArrowUp" });
    // Then: Verify the expected result in the assertions below.
    expect(remove).toHaveFocus();
    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(remove, { key: "Home" });
    // Then: Verify the expected result in the assertions below.
    expect(edit).toHaveFocus();
    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(edit, { key: "End" });
    // Then: Verify the expected result in the assertions below.
    expect(remove).toHaveFocus();
    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(remove, { key: "ArrowDown" });
    // Then: Verify the expected result in the assertions below.
    expect(edit).toHaveFocus();
    // When: Exercise `fireEvent.keyDown` with the prepared inputs.
    fireEvent.keyDown(edit, { key: "Escape" });
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("keeps menu items out of the Tab sequence and moves Tab to the next external control", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <>
        <button type="button">Previous control</button>
        <ControlledMenu {...labels} items={items()} />
        <button type="button">Next control</button>
      </>
    );
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: labels.triggerLabel }));
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    const remove = screen.getByRole("menuitem", { name: "Delete" });
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(edit).toHaveFocus());

    expect(edit).toHaveAttribute("tabindex", "-1");
    expect(remove).toHaveAttribute("tabindex", "-1");
    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => fireEvent.keyDown(edit, { key: "Tab" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next control" })).toHaveFocus();
  });

  it("moves Shift+Tab to the previous external control before the trigger", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <>
        <button type="button">Previous control</button>
        <ControlledMenu {...labels} items={items()} />
        <button type="button">Next control</button>
      </>
    );
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: labels.triggerLabel }));
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(edit).toHaveFocus());

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => fireEvent.keyDown(edit, { key: "Tab", shiftKey: true }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous control" })).toHaveFocus();
  });

  it("skips disabled, hidden, and inert controls before focusing an explicit tab stop", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <>
        <ControlledMenu {...labels} items={items()} />
        <button type="button" disabled tabIndex={0}>
          Disabled control
        </button>
        <div hidden>
          <button type="button">Hidden control</button>
        </div>
        <div inert>
          <button type="button">Inert control</button>
        </div>
        <details>
          <summary tabIndex={0}>Explicit tab stop</summary>
        </details>
        <button type="button">Next enabled control</button>
      </>
    );
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: labels.triggerLabel }));
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(edit).toHaveFocus());

    // When: Exercise `actAsync` with the prepared inputs.
    await actAsync(async () => fireEvent.keyDown(edit, { key: "Tab" }));

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("Explicit tab stop")).toHaveFocus();
  });

  it("PLAYWRIGHT-DECK-LIST-95 moves Tab and Shift+Tab to native disclosures beside the trigger", async () => {
    // Given: A disclosure on each side of the menu, followed by another control.
    render(
      <>
        <button type="button">Previous control</button>
        <details>
          <summary>Previous disclosure</summary>
        </details>
        <ControlledMenu {...labels} items={items()} />
        <details>
          <summary>Next disclosure</summary>
        </details>
        <button type="button">Next control</button>
      </>
    );

    // When: Tab leaves the open menu.
    fireEvent.click(screen.getByRole("button", { name: labels.triggerLabel }));
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus());
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Edit" }), { key: "Tab" });

    // Then: The menu closes and the next disclosure is not skipped.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByText("Next disclosure")).toHaveFocus();

    // When: Shift+Tab leaves the reopened menu.
    fireEvent.click(screen.getByRole("button", { name: labels.triggerLabel }));
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus());
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Edit" }), { key: "Tab", shiftKey: true });

    // Then: The previous disclosure receives focus.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByText("Previous disclosure")).toHaveFocus();
  });

  it("keeps the menu open when an ambiguous blur settles inside", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(<ControlledMenu {...labels} items={items()} />);
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: labels.triggerLabel }));
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    const remove = screen.getByRole("menuitem", { name: "Delete" });
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(edit).toHaveFocus());

    // When: Exercise `act` with the prepared inputs.
    act(() => {
      edit.blur();
      remove.focus();
    });

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("menu", { name: labels.menuLabel })).toBeInTheDocument();
    expect(remove).toHaveFocus();
  });

  it("keeps Edit active when an ambiguous blur microtask runs before the click", async () => {
    // Given: Prepare `editAction`, `trigger` and any shared test state below.
    const editAction = vi.fn();
    render(<ControlledMenu {...labels} items={items(editAction)} />);
    const trigger = screen.getByRole("button", { name: labels.triggerLabel });

    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(trigger);
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(edit).toHaveFocus());

    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      // Given: Use the current iteration or branch inputs from the enclosing case.
      await actAsync(async () => {
        edit.blur();
        await Promise.resolve();
      });
      // When: Exercise `fireEvent.click` with the prepared inputs.
      fireEvent.click(edit);

      // Then: Verify the expected result in the assertions below.
      expect(editAction).toHaveBeenCalledOnce();
    } finally {
      act(() => {
        vi.runOnlyPendingTimers();
      });
      vi.useRealTimers();
    }
  });

  it("keeps a newly opened sibling menu open after a stale blur timer runs", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(<SharedOpenMenus />);
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: "Open first actions" }));
    const firstEdit = screen.getByRole("menuitem", { name: "Edit" });
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(firstEdit).toHaveFocus());

    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      // Given: Use the current iteration or branch inputs from the enclosing case.
      act(() => firstEdit.blur());
      // When: Exercise `fireEvent.click` with the prepared inputs.
      fireEvent.click(screen.getByRole("button", { name: "Open second actions" }));

      const secondMenu = screen.getByRole("menu", { name: `second ${labels.menuLabel}` });
      // Then: Verify the expected result in the assertions below.
      expect(secondMenu).toBeInTheDocument();
      // When: Exercise `act` with the prepared inputs.
      act(() => vi.runOnlyPendingTimers());
      // Then: Verify the expected result in the assertions below.
      expect(secondMenu).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not close after its root unmounts during an ambiguous blur", () => {
    // Given: Prepare `onClose`, `view`, `edit` and any shared test state below.
    const onClose = vi.fn();
    const view = render(<ActionsMenu {...labels} items={items()} open onToggle={vi.fn()} onClose={onClose} />);
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    // When: Exercise `edit.focus` with the prepared inputs.
    edit.focus();

    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      // Given: Use the current iteration or branch inputs from the enclosing case.
      // When: Exercise `act` with the prepared inputs.
      act(() => edit.blur());
      view.unmount();
      act(() => vi.runOnlyPendingTimers());

      // Then: Verify the expected result in the assertions below.
      expect(onClose).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("closes when an ambiguous blur settles outside", async () => {
    // Given: Use this case's inputs and any shared test setup.
    render(
      <>
        <button type="button">External target</button>
        <ControlledMenu {...labels} items={items()} />
      </>
    );
    // When: Exercise `fireEvent.click` with the prepared inputs.
    fireEvent.click(screen.getByRole("button", { name: labels.triggerLabel }));
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    const external = screen.getByRole("button", { name: "External target" });
    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(edit).toHaveFocus());

    // When: Exercise `act` with the prepared inputs.
    act(() => {
      edit.blur();
      external.focus();
    });

    // Then: Verify the expected result in the assertions below.
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    expect(external).toHaveFocus();
  });

  it("disables the trigger and hides an open menu", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(<ActionsMenu {...labels} items={items()} open disabled onToggle={vi.fn()} onClose={vi.fn()} />);

    // Then: Verify the expected result in the assertions below.
    expect(screen.getByRole("button", { name: labels.triggerLabel })).toBeDisabled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
