# Cards

Cards hold front text, back text, and tags inside a deck.

## Sub-features

- `card-create` adds a card.
- `card-edit` changes front or back text.
- `card-delete` removes a card after confirmation.

## How to get to it (user POV)

- Create: open a deck, `Actions`, then `Add card`.
- Edit and delete: `Open actions for <front text>` in the deck's card list, then `Edit` or `Delete`.

## Driving it with Playwright

Preconditions: a deck created in this scenario (see [Decks](./decks.md)), with its page open. Define unique `front`.

- **Create.** `await page.getByRole("button", { name: "Actions", exact: true }).click(); await page.getByRole("menuitem", { name: "Add card" }).click(); await page.getByRole("textbox", { name: "Front text" }).fill(front); await page.getByRole("tab", { name: "Back", exact: true }).click(); await page.getByRole("textbox", { name: "Back text" }).fill("answer"); await page.getByRole("button", { name: "Create card" }).click();` A status reads ``Created card “${front}”.`` and `View ${front}` is listed.
- **Edit.** `` await page.getByRole("button", { name: `Open actions for ${front}` }).click(); await page.getByRole("menuitem", { name: "Edit" }).click(); await page.getByRole("textbox", { name: "Front text" }).fill(front + " edited"); await page.getByRole("button", { name: "Save changes" }).click(); `` A status reads ``Updated card “${front} edited”.``.
- **Persist.** `await page.reload();` `View ${front} edited` is still listed.
- **Delete.** `` await page.getByRole("button", { name: `Open actions for ${front} edited` }).click(); await page.getByRole("menuitem", { name: "Delete" }).click(); await page.getByRole("alertdialog", { name: "Delete card?" }).getByRole("button", { name: "Delete card" }).click(); `` A status reads ``Deleted card “${front} edited”.`` and `No cards yet` shows.
- **Persist delete.** `await page.reload();` `No cards yet` still shows.
- **Side effect.** `(await listDocuments("card")).filter((d) => d.fields.frontText?.stringValue.startsWith(front));` The result is empty while anonymous.

## Gotchas

- Front and back editors are separate tabs; select `Back` before filling `Back text`.
- Wait for the post-save navigation back to the deck before the next action.
