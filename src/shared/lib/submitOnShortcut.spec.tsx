import type * as React from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { isBareKey, submitOnShortcut } from "./submitOnShortcut";

const renderShortcutForm = (onSubmit: (event: React.FormEvent) => void, { submitDisabled = false } = {}) => {
  render(
    <form onSubmit={onSubmit} onKeyDown={submitOnShortcut}>
      <input aria-label="Name" />
      <textarea aria-label="Back" />
      <select aria-label="Kind">
        <option>Basic</option>
      </select>
      <button type="button">Expand</button>
      <dialog open>
        <textarea aria-label="Expanded front" />
      </dialog>
      <button type="submit" disabled={submitDisabled}>
        Save
      </button>
    </form>
  );
};

/** Stands in for a form's submit handler without letting jsdom navigate. */
const submitSpy = () => vi.fn((event: React.FormEvent) => event.preventDefault());

describe("PLAYWRIGHT-CARD-CREATE-13 PLAYWRIGHT-DECK-CREATE-07 PLAYWRIGHT-CARD-EDIT-20 PLAYWRIGHT-CARD-EDIT-21 submitOnShortcut", () => {
  it.each([
    { field: "Name", modifier: { ctrlKey: true } },
    { field: "Back", modifier: { metaKey: true } },
    { field: "Kind", modifier: { ctrlKey: true } },
  ])("saves once with $modifier+Enter from the $field field", ({ field, modifier }) => {
    // Given: A form with a focused field and an enabled submit button.
    const onSubmit = submitSpy();
    renderShortcutForm(onSubmit);
    const input = screen.getByRole(field === "Kind" ? "combobox" : "textbox", { name: field });

    // When: The modifier and Enter are pressed.
    const notPrevented = fireEvent.keyDown(input, { key: "Enter", ...modifier });
    // Then: The form submits through its submit button, and the key does not reach the field.
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(notPrevented).toBe(false);

    // When: The held keys repeat Enter.
    fireEvent.keyDown(input, { key: "Enter", repeat: true, ...modifier });
    // Then: The form is still submitted only once.
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it.each([
    { name: "Enter without a modifier", init: { key: "Enter" } },
    { name: "Control with another key", init: { key: "a", ctrlKey: true } },
  ])("leaves $name to the field", ({ init }) => {
    // Given: A form with a focused multi-line field.
    const onSubmit = submitSpy();
    renderShortcutForm(onSubmit);

    // When: A key other than the save shortcut is pressed.
    const notPrevented = fireEvent.keyDown(screen.getByRole("textbox", { name: "Back" }), init);

    // Then: The form does not submit and the field keeps the key.
    expect(onSubmit).not.toHaveBeenCalled();
    expect(notPrevented).toBe(true);
  });

  it.each([
    { name: "arrives while composing", init: { isComposing: true } },
    { name: "arrives after compositionend as in Safari", init: { keyCode: 229 } },
  ])("keeps the input when the Enter that confirms an IME conversion $name", ({ init }) => {
    // Given: A form with a focused field that is converting text through an IME.
    const onSubmit = submitSpy();
    renderShortcutForm(onSubmit);

    // When: Control+Enter confirms the conversion.
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), { key: "Enter", ctrlKey: true, ...init });

    // Then: The form does not submit.
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    { name: "a dialog inside the form", target: () => screen.getByRole("textbox", { name: "Expanded front" }) },
    { name: "a control that is not a field", target: () => screen.getByRole("button", { name: "Expand" }) },
  ])("leaves the shortcut to $name", ({ target }) => {
    // Given: A form whose focused element is not one of its own fields.
    const onSubmit = submitSpy();
    renderShortcutForm(onSubmit);

    // When: Control+Enter is pressed there.
    const notPrevented = fireEvent.keyDown(target(), { key: "Enter", ctrlKey: true });

    // Then: The form does not submit and the element keeps the key.
    expect(onSubmit).not.toHaveBeenCalled();
    expect(notPrevented).toBe(true);
  });

  it("keeps the disabled submit button's guard", () => {
    // Given: A form whose submit button is disabled while it saves.
    const onSubmit = submitSpy();
    renderShortcutForm(onSubmit, { submitDisabled: true });

    // When: Control+Enter is pressed in a field.
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), { key: "Enter", ctrlKey: true });

    // Then: The form does not submit again.
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("PLAYWRIGHT-ACCOUNT-09 PLAYWRIGHT-SETTINGS-11 isBareKey", () => {
  it.each([
    { init: { key: "t" }, expected: true },
    { init: { key: "s" }, expected: false },
    { init: { key: "t", ctrlKey: true }, expected: false },
    { init: { key: "t", metaKey: true }, expected: false },
    { init: { key: "t", altKey: true }, expected: false },
  ])("matches t without a browser modifier: $init is $expected", ({ init, expected }) => {
    // Given: A key event with the listed key and modifier.
    const event = new KeyboardEvent("keydown", init);

    // When: The event is compared with the t shortcut.
    const matches = isBareKey(event, "t");

    // Then: Only t pressed on its own matches.
    expect(matches).toBe(expected);
  });
});
