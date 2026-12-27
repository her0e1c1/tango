# Cards

Cards hold front text, back text, and tags inside a deck.

## Sub-features

- `card-create` adds a card.
- `card-edit` changes front or back text.
- `card-answer-preview` shows the answer in a dialog on the deck page.
- `card-delete` removes a card after confirmation.

## How to get to it (user POV)

- Create: open a deck and click **Add card** (shown as **Add**) beside the sort order and **Filters**. An empty deck also shows **Add card** in **No cards yet**.
- Preview: `View <front text>` in the deck's card list.
- Edit and delete: `Open actions for <front text>` in the deck's card list, then `Edit` or `Delete`. The preview also has **Edit**, and saving from there opens the same card again.

## Driving it with Playwright

Preconditions: a deck created in this scenario (see [Decks](./decks.md)), with its page open. Define unique `front`.

- **Create.** Verify that the level-one heading shows the deck name. In an empty deck, scope the **Add card**
  button to `page.getByRole("region", { name: "No cards yet", exact: true })`. Fill **Front text** with `front`.
  Select the **Back** tab, fill **Back text** with `answer`, and click **Create card**.
  A status reads ``Created card “${front}”.`` and `View ${front}` is listed.
- **Preview.** Click `View ${front}`. Verify that the dialog is named for the card's front text.
  Verify that its **Back** tab panel has focus and shows `answer`. Select the **Front** tab and verify that only `front` is shown.
  With more cards in the list, **Next card** and **Previous card** move between them and update the position.
  Each card reached this way starts on its front. **Show back** between the two arrows shows its answer.
  Click **Close card** and verify that focus returns to `View ${front}`.
- **Edit.** `` await page.getByRole("button", { name: `Open actions for ${front}` }).click(); await page.getByRole("menuitem", { name: "Edit" }).click(); await page.getByRole("textbox", { name: "Front text" }).fill(front + " edited"); await page.getByRole("button", { name: "Save changes" }).click(); `` A status reads ``Updated card “${front} edited”.``.
- **Persist.** `await page.reload();` `View ${front} edited` is still listed.
- **Side effect.** `(await listDocuments("card")).filter((d) => d.fields.frontText?.stringValue.startsWith(front));` Check while the card exists. The result is empty while anonymous.
- **Delete.** `` await page.getByRole("button", { name: `Open actions for ${front} edited` }).click(); await page.getByRole("menuitem", { name: "Delete" }).click(); await page.getByRole("alertdialog", { name: "Delete card?" }).getByRole("button", { name: "Delete card" }).click(); `` A status reads ``Deleted card “${front} edited”.``.
- **Persist delete.** Reload immediately after the deletion status and verify that `No cards yet` still shows.

## Save with the keyboard

Press Ctrl+Enter or Cmd+Enter from a focused field in the card form. In the Create recipe, call
`await page.getByRole("textbox", { name: "Back text", exact: true }).press("ControlOrMeta+Enter");`
In the Edit recipe, press the shortcut from `Front text`. Verify the same status and persistence as with the save button.

Select **Back**, open **Expand Back**, and fill **Back text** inside the dialog.
Press the shortcut there. Verify that the dialog stays open and the form URL stays the same.
Click **Done** and verify that **Back text** keeps the draft. Press the shortcut from the form field to save.

## Gotchas

- Front and back editors are separate tabs; select `Back` before filling `Back text`.
- Wait for the post-save navigation back to the deck before the next action.
