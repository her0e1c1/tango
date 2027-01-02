# Deck Edit Playwright Integration テスト仕様書

## 目的

Check editing deck details while retaining unrelated preferences. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-DECK-FORM-04 | interaction | 正常系 | [Confirm deletion of 24 cards and retain the other deck](#playwright-deck-form-04) |
| PLAYWRIGHT-DECK-FORM-05 | interaction | 正常系 | [Cancel deletion with Cancel](#playwright-deck-form-05) |
| PLAYWRIGHT-DECK-FORM-06 | interaction | 正常系 | [Pending deletion locks confirmation, cancellation and Escape](#playwright-deck-form-06) |
| PLAYWRIGHT-DECK-EDIT-01 | render | 正常系 | [Saved inputs belong only to the selected deck](#playwright-deck-edit-01) |
| PLAYWRIGHT-DECK-EDIT-02 | interaction | 正常系 | [Save updates the real routed deck list](#playwright-deck-edit-02) |
| PLAYWRIGHT-DECK-EDIT-03 | interaction | 異常系 | [Failed save retains values for retry](#playwright-deck-edit-03) |
| PLAYWRIGHT-DECK-EDIT-04 | interaction | 異常系 | [Required name: language=en, input=""](#playwright-deck-edit-04) |
| PLAYWRIGHT-DECK-EDIT-05 | interaction | 異常系 | [System language changes retain the draft, error relation and focus](#playwright-deck-edit-05) |
| PLAYWRIGHT-DECK-EDIT-06 | interaction | 正常系 | [Keeps the navigation dialog focused when notifications dismiss](#playwright-deck-edit-06) |
| PLAYWRIGHT-DECK-EDIT-07 | interaction | 正常系 | [Keep editing preserves a draft and a later discard returns to saved values](#playwright-deck-edit-07) |
| PLAYWRIGHT-DECK-EDIT-08 | interaction | 正常系 | [Saves editable fields while keeping card content and legacy metadata](#playwright-deck-edit-08) |
| PLAYWRIGHT-DECK-EDIT-09 | interaction | 異常系 | [Control+Enter from Display format shows the name error like Save changes](#playwright-deck-edit-09) |
| PLAYWRIGHT-DECK-EDIT-51 | interaction | 正常系 | [A deck saved with a language alias keeps it, and each language is offered once](#playwright-deck-edit-51) |
| PLAYWRIGHT-DECK-EDIT-50 | interaction | 正常系 | [A save continues after leaving, as the confirmation explains](#playwright-deck-edit-50) |
| PLAYWRIGHT-DECK-EDIT-52 | interaction | 異常系 | [Deleting a deck that left the loaded data explains why and keeps the draft](#playwright-deck-edit-52) |
| PLAYWRIGHT-DECK-EDIT-54 | interaction | 正常系 | [Go back past the deck list at once after editing a deck](#playwright-deck-edit-54) |

<a id="playwright-deck-form-04"></a>

### PLAYWRIGHT-DECK-FORM-04 Confirm deletion of 24 cards and retain the other deck

カテゴリ: `interaction`

区分: 正常系

Given:

- the selected deck has twenty-four cards and the danger zone mentions its study records

When:

- deletion is requested

Then:

- the dialog identifies the target, the number of cards and the effect on Study history

When:

- deletion is confirmed

Then:

- the dialog closes and only the other deck remains

<a id="playwright-deck-form-05"></a>

### PLAYWRIGHT-DECK-FORM-05 Cancel deletion with Cancel

カテゴリ: `interaction`

区分: 正常系

Given:

- Cancel deletion with Cancel
- Cancel deletion with Escape
- deletion confirmation is open

When:

- deletion is cancelled

Then:

- the unchanged editor remains without a deletion notification

<a id="playwright-deck-form-06"></a>

### PLAYWRIGHT-DECK-FORM-06 Pending deletion locks confirmation, cancellation and Escape

カテゴリ: `interaction`

区分: 正常系

Given:

- deletion I/O is held pending

When:

- deletion is confirmed

Then:

- both actions are locked and Escape cannot dismiss

When:

- I/O finishes

Then:

- the editor finishes deletion normally

<a id="playwright-deck-edit-01"></a>

### PLAYWRIGHT-DECK-EDIT-01 Saved inputs belong only to the selected deck

カテゴリ: `render`

区分: 正常系

Given:

- distinct saved deck values

When:

- the selected deck editor is displayed

Then:

- its name and format are shown without the other name

<a id="playwright-deck-edit-02"></a>

### PLAYWRIGHT-DECK-EDIT-02 Save updates the real routed deck list

カテゴリ: `interaction`

区分: 正常系

Given:

- a valid deck form and successful external save

When:

- valid values are saved

Then:

- the saved deck is usable alongside the untouched other deck

<a id="playwright-deck-edit-03"></a>

### PLAYWRIGHT-DECK-EDIT-03 Failed save retains values for retry

カテゴリ: `interaction`

区分: 異常系

Given:

- external saving will reject

When:

- a valid draft is submitted

Then:

- a safe failure and editable values are retained

<a id="playwright-deck-edit-04"></a>

### PLAYWRIGHT-DECK-EDIT-04 Required name: language=en, input=""

カテゴリ: `interaction`

区分: 異常系

Given:

- Required name: language=en, input=""
- Required name: language=en, input="   "
- Required name: language=ja, input=""
- Required name: language=ja, input="   "
- the localized form has an invalid name and valid display format

When:

- saving is requested

Then:

- the name error is announced on the field and saving has not started

<a id="playwright-deck-edit-05"></a>

### PLAYWRIGHT-DECK-EDIT-05 System language changes retain the draft, error relation and focus

カテゴリ: `interaction`

区分: 異常系

Given:

- the System language form has a visible required-name error

When:

- the browser language changes without resubmitting

Then:

- the same focused input retains its value and translated error

<a id="playwright-deck-edit-06"></a>

### PLAYWRIGHT-DECK-EDIT-06 Keeps the navigation dialog focused when notifications dismiss

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps the navigation dialog focused when notifications dismiss
- keeps the navigation dialog focused when notifications replace
- an unsaved deck name and a visible background notification

When:

- the user attempts to leave and the notification changes

Then:

- Keep editing remains focused and restores the unchanged draft

<a id="playwright-deck-edit-07"></a>

### PLAYWRIGHT-DECK-EDIT-07 Keep editing preserves a draft and a later discard returns to saved values

カテゴリ: `interaction`

区分: 正常系

Given:

- an unsaved deck name

When:

- leaving is requested and cancelled

Then:

- the draft stays in the same editor

When:

- a second leave attempt discards the changes

Then:

- the saved name appears without any save request

<a id="playwright-deck-edit-08"></a>

### PLAYWRIGHT-DECK-EDIT-08 Saves editable fields while keeping card content and legacy metadata

カテゴリ: `interaction`

区分: 正常系

Given:

- a deck with existing card content is open for editing

When:

- the user changes the name and display format and saves

Then:

- the list shows success and reopening restores both fields

<a id="playwright-deck-edit-09"></a>

### PLAYWRIGHT-DECK-EDIT-09 Control+Enter from Display format shows the name error like Save changes

カテゴリ: `interaction`

区分: 異常系

Given:

- a blank name and focus in Display format

When:

- press Control+Enter

Then:

- Deck name is focused with its required error and nothing is saved

<a id="playwright-deck-edit-51"></a>

### PLAYWRIGHT-DECK-EDIT-51 A deck saved with a language alias keeps it, and each language is offered once

カテゴリ: `interaction`

区分: 正常系

Given:

- a deck whose saved display format is golang, another name of go

When:

- the deck editor is displayed

Then:

- golang is selected and takes the place of go, and no other language is listed twice

When:

- only the name is changed and saved

Then:

- the saved deck has the new name and keeps golang

<a id="playwright-deck-edit-50"></a>

### PLAYWRIGHT-DECK-EDIT-50 A save continues after leaving, as the confirmation explains

カテゴリ: `interaction`

区分: 正常系

Given:

- a renamed deck is saving with a delayed response

When:

- the user tries to leave through the header

Then:

- the confirmation says that the save continues and its result is announced

When:

- the user leaves and the save succeeds

Then:

- the deck list shows the new name and the saved-deck notification

<a id="playwright-deck-edit-52"></a>

### PLAYWRIGHT-DECK-EDIT-52 Deleting a deck that left the loaded data explains why and keeps the draft

カテゴリ: `interaction`

区分: 異常系

Given:

- an unsaved name and an open deletion confirmation for a deck that leaves the loaded data

When:

- deletion is confirmed

Then:

- the confirmation closes and a failure is reported

When:

- deletion is requested again

Then:

- a message says that the deck is no longer available, and the draft stays without a deletion

When:

- the editor is left and the draft is discarded

Then:

- the deck list shows only the other deck

<a id="playwright-deck-edit-54"></a>

### PLAYWRIGHT-DECK-EDIT-54 Go back past the deck list at once after editing a deck

カテゴリ: `interaction`

区分: 正常系

Given:

- goes back past the deck list at once after the edit ends with save
- goes back past the deck list at once after the edit ends with cancel
- goes back past the deck list at once after the edit ends with delete
- the cards of one deck and then the deck list were opened

When:

- the other deck is opened for editing and then saved, cancelled or deleted

Then:

- the deck list is shown

When:

- the browser goes back once

Then:

- the cards opened before the deck list are shown
