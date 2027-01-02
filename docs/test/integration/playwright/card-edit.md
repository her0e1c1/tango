# Card Edit Playwright Integration テスト仕様書

## 目的

Check editing, preview, keyboard use and delayed save results when leaving the editor. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-CARD-FORM-01 | interaction | 正常系 | [Retains the front draft across tabs](#playwright-card-form-01) |
| PLAYWRIGHT-CARD-FORM-02 | interaction | 正常系 | [Selects an unchecked raw tag and updates its summary](#playwright-card-form-02) |
| PLAYWRIGHT-CARD-FORM-03 | interaction | 異常系 | [Associates Japanese validation and document language](#playwright-card-form-03) |
| PLAYWRIGHT-CARD-FORM-04 | interaction | 正常系 | [Open the answer preview](#playwright-card-form-04) |
| PLAYWRIGHT-CARD-FORM-06 | interaction | 正常系 | [Retains both expanded drafts and restores focus](#playwright-card-form-06) |
| PLAYWRIGHT-CARD-FORM-07 | interaction | 正常系 | [Retains custom selections, summary count, focus, and saved tags](#playwright-card-form-07) |
| PLAYWRIGHT-CARD-FORM-08 | interaction | 正常系 | [Switches selected side and tab focus with all navigation keys](#playwright-card-form-08) |
| PLAYWRIGHT-CARD-FORM-09 | interaction | 異常系 | [Reveals and describes invalid back in ordinary and expanded editing](#playwright-card-form-09) |
| PLAYWRIGHT-CARD-FORM-10 | interaction | 異常系 | [Translates unknown RHF errors without leaking diagnostics](#playwright-card-form-10) |
| PLAYWRIGHT-CARD-FORM-11 | interaction | 異常系 | [Corrects a translated error without losing drafts or tags](#playwright-card-form-11) |
| PLAYWRIGHT-CARD-FORM-12 | interaction | 正常系 | [Previews incomplete raw content without saving or validation](#playwright-card-form-12) |
| PLAYWRIGHT-CARD-FORM-13 | interaction | 異常系 | [Updates expanded math preview and retains the front error](#playwright-card-form-13) |
| PLAYWRIGHT-CARD-FORM-14 | interaction | 正常系 | [Match code presentation to the selected format](#playwright-card-form-14) |
| PLAYWRIGHT-CARD-FORM-15 | interaction | 正常系 | [Updates open preview after format tag changes](#playwright-card-form-15) |
| PLAYWRIGHT-CARD-FORM-16 | interaction | 正常系 | [Preserve preview when the language changes](#playwright-card-form-16) |
| PLAYWRIGHT-CARD-FORM-20 | interaction | 正常系 | [Disables editing and departure during a pending save](#playwright-card-form-20) |
| PLAYWRIGHT-CARD-FORM-21 | interaction | 正常系 | [Retains the opening snapshot after external store updates](#playwright-card-form-21) |
| PLAYWRIGHT-CARD-FORM-22 | interaction | 異常系 | [Focuses the invalid front before the invalid back](#playwright-card-form-22) |
| PLAYWRIGHT-CARD-FORM-23 | interaction | 異常系 | [Preserves a failed edit and explicitly retries the same content](#playwright-card-form-23) |
| PLAYWRIGHT-CARD-FORM-24 | interaction | 正常系 | [Edits tag drafts directly without confirmation](#playwright-card-form-24) |
| PLAYWRIGHT-CARD-FORM-25 | interaction | 異常系 | [Reject blank and duplicate tags](#playwright-card-form-25) |
| PLAYWRIGHT-CARD-EDIT-01 | interaction | 正常系 | [Reaches overflowing preview before other controls](#playwright-card-edit-01) |
| PLAYWRIGHT-CARD-EDIT-02 | interaction | 正常系 | [Keep focus in the expanded editor after closing preview](#playwright-card-edit-02) |
| PLAYWRIGHT-CARD-EDIT-03 | interaction | 正常系 | [Protects the draft and traps leave-dialog focus](#playwright-card-edit-03) |
| PLAYWRIGHT-CARD-EDIT-04 | interaction | 正常系 | [Previews changing language tags and preserves expanded native undo](#playwright-card-edit-04) |
| PLAYWRIGHT-CARD-EDIT-05 | interaction | 正常系 | [Apply suggested tags to the draft](#playwright-card-edit-05) |
| PLAYWRIGHT-CARD-EDIT-06 | interaction | 正常系 | [Preserves raw tag drafts until save and removes unblurred candidates](#playwright-card-edit-06) |
| PLAYWRIGHT-CARD-EDIT-07 | interaction | 正常系 | [Preserves raw tag drafts until save and removes unblurred candidates](#playwright-card-edit-07) |
| PLAYWRIGHT-CARD-EDIT-08 | interaction | 正常系 | [Preserves raw tag drafts until save and removes unblurred candidates](#playwright-card-edit-08) |
| PLAYWRIGHT-CARD-EDIT-09 | interaction | 正常系 | [Saves both sides and tags while preserving unrelated cards](#playwright-card-edit-09) |
| PLAYWRIGHT-CARD-EDIT-10 | interaction | 正常系 | [Keep the current route when a save completes after navigation](#playwright-card-edit-10) |
| PLAYWRIGHT-CARD-EDIT-11 | interaction | 正常系 | [Announce success once after a refused sign-out](#playwright-card-edit-11) |
| PLAYWRIGHT-CARD-EDIT-12 | interaction | 正常系 | [A removed deck discards the old save notification and releases later work](#playwright-card-edit-12) |
| PLAYWRIGHT-CARD-EDIT-13 | interaction | 異常系 | [Defer card errors until the current owner returns and discard stale failures](#playwright-card-edit-13) |
| PLAYWRIGHT-CARD-EDIT-14 | interaction | 正常系 | [Preserve the unsaved changes dialog across notifications](#playwright-card-edit-14) |
| PLAYWRIGHT-CARD-EDIT-15 | interaction | 正常系 | [Saving an edited card prevents repeated submission and conflicting actions](#playwright-card-edit-15) |
| PLAYWRIGHT-CARD-EDIT-16 | interaction | 異常系 | [Shows tab and expanded errors while preserving saved data](#playwright-card-edit-16) |
| PLAYWRIGHT-CARD-EDIT-17 | interaction | 正常系 | [Discards tag drafts and restores the original names on reopening](#playwright-card-edit-17) |
| PLAYWRIGHT-CARD-EDIT-18 | interaction | 異常系 | [Keep validation and draft text across system language changes](#playwright-card-edit-18) |
| PLAYWRIGHT-CARD-EDIT-19 | interaction | 異常系 | [Retains recovery guidance on an unavailable card route /edit](#playwright-card-edit-19) |
| PLAYWRIGHT-CARD-EDIT-20 | interaction | 異常系 | [Shows the same errors and focus as Save changes for Control+Enter](#playwright-card-edit-20) |
| PLAYWRIGHT-CARD-EDIT-21 | interaction | 正常系 | [Ignores the save shortcut during composition, in a dialog, and while saving](#playwright-card-edit-21) |
| PLAYWRIGHT-CARD-EDIT-22 | render | 正常系 | [Shows Save changes on a phone without scrolling](#playwright-card-edit-22) |
| PLAYWRIGHT-CARD-EDIT-23 | interaction | 正常系 | [Types into the added tag name at once](#playwright-card-edit-23) |
| PLAYWRIGHT-CARD-EDIT-24 | interaction | 異常系 | [Requires an added tag name after leaving it empty](#playwright-card-edit-24) |
| PLAYWRIGHT-CARD-EDIT-25 | interaction | 正常系 | [Keep editing dialogs open when Escape cancels an IME conversion](#playwright-card-edit-25) |
| PLAYWRIGHT-CARD-EDIT-79 | interaction | 正常系 | [Footnote links stay in the expanded preview while both previews are open](#playwright-card-edit-79) |
| PLAYWRIGHT-CARD-EDIT-81 | interaction | 正常系 | [Reaches and scrolls a wide table and wide code with the keyboard in the expanded preview](#playwright-card-edit-81) |
| PLAYWRIGHT-CARD-EDIT-46 | interaction | 正常系 | [Shows focus and selected tags in forced colors](#playwright-card-edit-46) |
| PLAYWRIGHT-CARD-EDIT-78 | interaction | 正常系 | [Keeps focus in the tag editor after deselecting a draft tag](#playwright-card-edit-78) |
| PLAYWRIGHT-CARD-EDIT-85 | interaction | 正常系 | [Edit the end of a long answer and save it on a small screen](#playwright-card-edit-85) |
| PLAYWRIGHT-CARD-EDIT-76 | interaction | 正常系 | [Confirm browser Back above an open editing dialog](#playwright-card-edit-76) |
| PLAYWRIGHT-CARD-EDIT-77 | interaction | 正常系 | [Closes without saving or announcing an update when nothing changed](#playwright-card-edit-77) |
| PLAYWRIGHT-CARD-EDIT-82 | interaction | 正常系 | [Browser Back after a footnote jump in the preview confirms once and keeps the draft](#playwright-card-edit-82) |
| PLAYWRIGHT-CARD-EDIT-66 | interaction | 異常系 | [Leaving during a save is explained until the save fails](#playwright-card-edit-66) |
| PLAYWRIGHT-CARD-EDIT-80 | interaction | 正常系 | [Reaches and scrolls a wide formula with the keyboard in the expanded preview](#playwright-card-edit-80) |
| PLAYWRIGHT-CARD-FORM-27 | interaction | 正常系 | [Tells which tag sets the display format of the card](#playwright-card-form-27) |

<a id="playwright-card-form-01"></a>

### PLAYWRIGHT-CARD-FORM-01 Retains the front draft across tabs

カテゴリ: `interaction`

区分: 正常系

Given:

- an existing card edit

When:

- replace the prompt and switch away and back

Then:

- retain the prompt

<a id="playwright-card-form-02"></a>

### PLAYWRIGHT-CARD-FORM-02 Selects an unchecked raw tag and updates its summary

カテゴリ: `interaction`

区分: 正常系

Given:

- a raw candidate not selected by the existing card

When:

- open tag editing and select raw

Then:

- raw is checked and included in the summary

<a id="playwright-card-form-03"></a>

### PLAYWRIGHT-CARD-FORM-03 Associates Japanese validation and document language

カテゴリ: `interaction`

区分: 異常系

Given:

- Japanese edit with an empty front

When:

- save

Then:

- expose the translated required error

<a id="playwright-card-form-04"></a>

### PLAYWRIGHT-CARD-FORM-04 Open the answer preview

カテゴリ: `interaction`

区分: 正常系

Given:

- renders bold math at width 1280
- renders bold math at width 375
- a math answer

When:

- open the answer preview

Then:

- render the draft, math, and the preview region

<a id="playwright-card-form-06"></a>

### PLAYWRIGHT-CARD-FORM-06 Retains both expanded drafts and restores focus

カテゴリ: `interaction`

区分: 正常系

Given:

- both sides ready to edit

When:

- edit the front and expand then edit the back

Then:

- retain both values and restore expansion trigger focus

<a id="playwright-card-form-07"></a>

### PLAYWRIGHT-CARD-FORM-07 Retains custom selections, summary count, focus, and saved tags

カテゴリ: `interaction`

区分: 正常系

Given:

- custom and language selected

When:

- deselect and reselect custom, add math, and reopen

Then:

- retain all selected tags

When:

- close with Escape

Then:

- return focus and describe all three tags in the compact summary

When:

- save

Then:

- submit only the selected tags and show them on the saved card

<a id="playwright-card-form-08"></a>

### PLAYWRIGHT-CARD-FORM-08 Switches selected side and tab focus with all navigation keys

カテゴリ: `interaction`

区分: 正常系

Given:

- front tab focused

When:

- press `{key}`

Then:

- `{side}` is selected, focused, and visible

<a id="playwright-card-form-09"></a>

### PLAYWRIGHT-CARD-FORM-09 Reveals and describes invalid back in ordinary and expanded editing

カテゴリ: `interaction`

区分: 異常系

Given:

- an empty back

When:

- save

Then:

- select and focus the invalid back without a write

When:

- expand Back

Then:

- the expanded field remains invalid with its alert

When:

- close and return to Front

Then:

- preserve Front

<a id="playwright-card-form-10"></a>

### PLAYWRIGHT-CARD-FORM-10 Translates unknown RHF errors without leaking diagnostics

カテゴリ: `interaction`

区分: 異常系

Given:

- a real editor model with a public RHF unknown error

When:

- expand Front and change language

Then:

- preserve input and show the generic translated error

When:

- finish expanded editing

Then:

- preserve the generic error in normal editing

<a id="playwright-card-form-11"></a>

### PLAYWRIGHT-CARD-FORM-11 Corrects a translated error without losing drafts or tags

カテゴリ: `interaction`

区分: 異常系

Given:

- an empty front and unsaved Japanese back

When:

- validate and change language

Then:

- keep the screen and tag summary without submission

When:

- correct the front in expanded editing

Then:

- retain the Japanese back draft

When:

- save the corrected card

Then:

- save the corrected front and read the retained answer

<a id="playwright-card-form-12"></a>

### PLAYWRIGHT-CARD-FORM-12 Previews incomplete raw content without saving or validation

カテゴリ: `interaction`

区分: 正常系

Given:

- an incomplete raw draft

When:

- open Back preview

Then:

- render the multiline raw answer

When:

- close with Enter

Then:

- restore focus and preserve both drafts without errors or writes

<a id="playwright-card-form-13"></a>

### PLAYWRIGHT-CARD-FORM-13 Updates expanded math preview and retains the front error

カテゴリ: `interaction`

区分: 異常系

Given:

- a front validation error

When:

- enter math in expanded Back and preview it

Then:

- render strong, math, and table

When:

- update the still-open preview

Then:

- preview updates immediately

When:

- close and return to Front

Then:

- the existing front error remains

<a id="playwright-card-form-14"></a>

### PLAYWRIGHT-CARD-FORM-14 Match code presentation to the selected format

カテゴリ: `interaction`

区分: 正常系

Given:

- chooses python with initial dark false
- chooses typescript with initial dark false
- chooses typescript with initial dark true
- chooses md with initial dark false
- a deck category, ordered tags, and theme

When:

- open the code preview

Then:

- render the chosen language and current theme without math

When:

- change theme

Then:

- update the open code preview theme

<a id="playwright-card-form-15"></a>

### PLAYWRIGHT-CARD-FORM-15 Updates open preview after format tag changes

カテゴリ: `interaction`

区分: 正常系

Given:

- a python-tagged math deck draft

When:

- preview Back

Then:

- show python code

When:

- remove python

Then:

- use math markdown

When:

- select raw

Then:

- show literal draft without changing the input

<a id="playwright-card-form-16"></a>

### PLAYWRIGHT-CARD-FORM-16 Preserve preview when the language changes

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps the preview open during language changes at width 1280
- keeps the preview open during language changes at width 375
- an open answer preview

When:

- change to Japanese

Then:

- translate the open region and expanded trigger

<a id="playwright-card-form-20"></a>

### PLAYWRIGHT-CARD-FORM-20 Disables editing and departure during a pending save

カテゴリ: `interaction`

区分: 正常系

Given:

- an external write held pending

When:

- change and save the front

Then:

- disable all editing and departure controls

When:

- finish persistence

Then:

- list the saved content once

<a id="playwright-card-form-21"></a>

### PLAYWRIGHT-CARD-FORM-21 Retains the opening snapshot after external store updates

カテゴリ: `interaction`

区分: 正常系

Given:

- Front text and Back text opened for editing

When:

- edit front and receive different remote content

Then:

- retain the draft front and opening back

<a id="playwright-card-form-22"></a>

### PLAYWRIGHT-CARD-FORM-22 Focuses the invalid front before the invalid back

カテゴリ: `interaction`

区分: 異常系

Given:

- both sides cleared while Back is active

When:

- save

Then:

- focus Front and expose both required errors without persistence

<a id="playwright-card-form-23"></a>

### PLAYWRIGHT-CARD-FORM-23 Preserves a failed edit and explicitly retries the same content

カテゴリ: `interaction`

区分: 異常系

Given:

- a failing first save

When:

- save an edited front

Then:

- retain editable content and show failure without success

When:

- retry

Then:

- save the same content and complete once

<a id="playwright-card-form-24"></a>

### PLAYWRIGHT-CARD-FORM-24 Edits tag drafts directly without confirmation

カテゴリ: `interaction`

区分: 正常系

Given:

- two selected tags

When:

- rename the first and remove the second

Then:

- retain name focus and value

When:

- remove the second tag

Then:

- remove its input and focus the remaining tag

When:

- add a new second tag

Then:

- require no alert or extra confirmation and do not save

When:

- close and reopen tag editing

Then:

- retain both edited names without a toast

When:

- close and save the card

Then:

- submit only the edited tag order

<a id="playwright-card-form-25"></a>

### PLAYWRIGHT-CARD-FORM-25 Reject blank and duplicate tags

カテゴリ: `interaction`

区分: 異常系

Given:

- rejects blank and duplicate tags until "new" correction
- rejects blank and duplicate tags until " new tag " correction
- a third tag input

When:

- enter invalid tag `{value}`

Then:

- expose the tag validation

When:

- close and try saving

Then:

- remain editing without persistence

When:

- correct the tag and save

Then:

- trim only edge spaces and save the corrected tags

Given:

- rejects renamed tag " "
- rejects renamed tag "kept"
- rejects renamed tag " kept "
- two saved tags

When:

- rename the first to an invalid value and leave the input

Then:

- show the matching validation error

When:

- try to save

Then:

- remain editing with unchanged saved tags

When:

- correct the first name and save

Then:

- save corrected names in order

<a id="playwright-card-edit-01"></a>

### PLAYWRIGHT-CARD-EDIT-01 Reaches overflowing preview before other controls

カテゴリ: `interaction`

区分: 正常系

Given:

- a long raw answer

When:

- open Back preview and press Tab

Then:

- focus the overflowing preview

<a id="playwright-card-edit-02"></a>

### PLAYWRIGHT-CARD-EDIT-02 Keep focus in the expanded editor after closing preview

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps focus in expanded editing at width 1280
- keeps focus in expanded editing at width 812
- expanded Back with preview closed

When:

- press Tab

Then:

- focus Done

When:

- press Shift+Tab

Then:

- return to the preview trigger

When:

- finish expanded editing with Done

Then:

- close the dialog and restore the expansion trigger focus

<a id="playwright-card-edit-03"></a>

### PLAYWRIGHT-CARD-EDIT-03 Protects the draft and traps leave-dialog focus

カテゴリ: `interaction`

区分: 正常系

Given:

- a dirty existing card

When:

- attempt to leave

Then:

- focus Keep editing

When:

- press `{key}`

Then:

- cycle focus within the dialog

When:

- dismiss with Escape

Then:

- restore trigger focus and preserve the editor and draft

When:

- reopen and Keep editing

Then:

- retain the draft

When:

- reopen and discard changes

Then:

- return to Deck list and retain original saved content

<a id="playwright-card-edit-04"></a>

### PLAYWRIGHT-CARD-EDIT-04 Previews changing language tags and preserves expanded native undo

カテゴリ: `interaction`

区分: 正常系

Given:

- an anonymous existing card with an unsaved answer

When:

- type in ordinary editing, toggle preview, and undo

Then:

- preserve native undo in ordinary editing

When:

- enter TypeScript and select its tag

Then:

- highlight TypeScript with the current theme

When:

- change the selected language to Markdown source

Then:

- keep Markdown as code without math

When:

- change the selected language to Python

Then:

- highlight the changed Python function

When:

- expand, type, toggle preview, and undo

Then:

- retain native undo history

When:

- enter updated Python and reopen expanded preview

Then:

- highlight the updated function name

When:

- close expanded editing

Then:

- keep inline input, preview, and route synchronized

When:

- attempt Header departure

Then:

- still guard unsaved changes

When:

- Keep editing

Then:

- retain the latest draft without saved changes

<a id="playwright-card-edit-05"></a>

### PLAYWRIGHT-CARD-EDIT-05 Apply suggested tags to the draft

カテゴリ: `interaction`

区分: 正常系

Given:

- scopes tag candidates and retains custom tags when other tags are empty=false
- scopes tag candidates and retains custom tags when other tags are empty=true
- an existing custom tag and deck-scoped candidate data

When:

- tag editing opens and a new tag is added

Then:

- the draft retains new and existing selections without saving the card

Given:

- fits expanded editors and scopes tag candidates in create and edit
- a linked account, same-deck chapter tag, and other-deck python tag at 390 by 844

When:

- expand `{side}`

Then:

- the `{side}` editor and backdrop fill the viewport

When:

- enter `{side}` and finish expanded editing

Then:

- preserve the `{side}` draft

When:

- open tag selection

Then:

- align tag selection with the viewport bottom and exclude the other deck's tag

When:

- select the same-deck tag, add a trimmed custom tag, and double-click Create card

Then:

- prevent another creation while the external write is pending

When:

- the external write succeeds and returns the created Card

Then:

- list one created Card with both sides, normalized tags, and success feedback

When:

- reopen the created Card in its real editor and open tag selection

Then:

- the editor also keeps the current Deck's tag and excludes the foreign Deck's tag

<a id="playwright-card-edit-06"></a>

### PLAYWRIGHT-CARD-EDIT-06 Preserves raw tag drafts until save and removes unblurred candidates

カテゴリ: `interaction`

区分: 正常系

Given:

- a saved card and unchanged neighboring cards

When:

- edit both sides and type the last character of a tag rename

Then:

- preserve typing focus and the renamed value

When:

- add surrounding spaces

Then:

- preserve whitespace while editing

When:

- press Enter in the tag input

Then:

- preserve the focused raw draft and do not submit the Card

When:

- close tag editing

Then:

- retain the back draft

When:

- switch to Front

Then:

- retain the front draft

When:

- reopen tags and remove the second tag

Then:

- leave one tag input

When:

- add an unblurred duplicate and click its candidate

Then:

- remove only the duplicate and retain the normalized original

When:

- add a new tag

Then:

- focus its input

When:

- immediately remove it through the candidate label

Then:

- remove its row

When:

- add it again

Then:

- do not save or ask for extra confirmation

When:

- save the Card

Then:

- save only this Card's edited sides and normalized tag order

<a id="playwright-card-edit-07"></a>

### PLAYWRIGHT-CARD-EDIT-07 Preserves raw tag drafts until save and removes unblurred candidates

カテゴリ: `interaction`

区分: 正常系

Given:

- a saved card and unchanged neighboring cards

When:

- edit both sides and type the last character of a tag rename

Then:

- preserve typing focus and the renamed value

When:

- add surrounding spaces

Then:

- preserve whitespace while editing

When:

- press Enter in the tag input

Then:

- preserve the focused raw draft and do not submit the Card

When:

- close tag editing

Then:

- retain the back draft

When:

- switch to Front

Then:

- retain the front draft

When:

- reopen tags and remove the second tag

Then:

- leave one tag input

When:

- add an unblurred duplicate and click its candidate

Then:

- remove only the duplicate and retain the normalized original

When:

- add a new tag

Then:

- focus its input

When:

- immediately remove it through the candidate label

Then:

- remove its row

When:

- add it again

Then:

- do not save or ask for extra confirmation

When:

- save the Card

Then:

- save only this Card's edited sides and normalized tag order

<a id="playwright-card-edit-08"></a>

### PLAYWRIGHT-CARD-EDIT-08 Preserves raw tag drafts until save and removes unblurred candidates

カテゴリ: `interaction`

区分: 正常系

Given:

- a saved card and unchanged neighboring cards

When:

- edit both sides and type the last character of a tag rename

Then:

- preserve typing focus and the renamed value

When:

- add surrounding spaces

Then:

- preserve whitespace while editing

When:

- press Enter in the tag input

Then:

- preserve the focused raw draft and do not submit the Card

When:

- close tag editing

Then:

- retain the back draft

When:

- switch to Front

Then:

- retain the front draft

When:

- reopen tags and remove the second tag

Then:

- leave one tag input

When:

- add an unblurred duplicate and click its candidate

Then:

- remove only the duplicate and retain the normalized original

When:

- add a new tag

Then:

- focus its input

When:

- immediately remove it through the candidate label

Then:

- remove its row

When:

- add it again

Then:

- do not save or ask for extra confirmation

When:

- save the Card

Then:

- save only this Card's edited sides and normalized tag order

<a id="playwright-card-edit-09"></a>

### PLAYWRIGHT-CARD-EDIT-09 Saves both sides and tags while preserving unrelated cards

カテゴリ: `interaction`

区分: 正常系

Given:

- a card with custom tags and another card in the same deck

When:

- both sides are edited and saved

Then:

- success returns to the deck and leaves other cards unchanged

When:

- the updated card is opened for editing again

Then:

- both persisted sides and the original custom tags are restored

<a id="playwright-card-edit-10"></a>

### PLAYWRIGHT-CARD-EDIT-10 Keep the current route when a save completes after navigation

カテゴリ: `interaction`

区分: 正常系

Given:

- an old edit announces completion without leaving /
- an old edit announces completion without leaving /card/form-candidate/edit
- a linked account is saving an edited card with a delayed response

When:

- the user leaves and the original save succeeds

Then:

- the current destination stays open and the saved-card notification appears

<a id="playwright-card-edit-11"></a>

### PLAYWRIGHT-CARD-EDIT-11 Announce success once after a refused sign-out

カテゴリ: `interaction`

区分: 正常系

Given:

- card save success during cancelled sign-out (checking, Home)
- card save success during cancelled sign-out (checking, Account)
- card save success during cancelled sign-out (after, Home)
- card save success during cancelled sign-out (after, Account)
- a pending edit and a sign-out request from Account

When:

- authentication is checked and the save response arrives before or after refusal

Then:

- no card notification appears during the check

When:

- the owner returns, including any later write response or restored deck

Then:

- the current page shows the result once unless a different owner, removed deck or newer save invalidated it

<a id="playwright-card-edit-12"></a>

### PLAYWRIGHT-CARD-EDIT-12 A removed deck discards the old save notification and releases later work

カテゴリ: `interaction`

区分: 正常系

Given:

- an edited card is saving while the user has left its editor

When:

- the owning deck disappears before the old save response succeeds

Then:

- the current screen remains usable without stale update feedback

<a id="playwright-card-edit-13"></a>

### PLAYWRIGHT-CARD-EDIT-13 Defer card errors until the current owner returns and discard stale failures

カテゴリ: `interaction`

区分: 異常系

Given:

- card save failure during cancelled sign-out (checking, Home)
- card save failure during cancelled sign-out (checking, Account)
- card save failure during cancelled sign-out (after, Home)
- card save failure during cancelled sign-out (after, Account)
- card save failure during cancelled sign-out (check, Home)
- card save failure during cancelled sign-out (check, Account)
- card save failure during cancelled sign-out (deck, Home)
- card save failure during cancelled sign-out (deck, Account)
- card save failure during cancelled sign-out (owner, Home)
- card save failure during cancelled sign-out (owner, Account)
- card save failure during cancelled sign-out (retry, Home)
- card save failure during cancelled sign-out (retry, Account)
- a pending edit and a sign-out request from Account

When:

- authentication is checked and the save response arrives before or after refusal

Then:

- no card notification appears during the check

When:

- the owner returns, including any later write response or restored deck

Then:

- the current page shows the result once unless a different owner, removed deck or newer save invalidated it

<a id="playwright-card-edit-14"></a>

### PLAYWRIGHT-CARD-EDIT-14 Preserve the unsaved changes dialog across notifications

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps the leave dialog interactive when a notification dismiss
- keeps the leave dialog interactive when a notification replace
- a dirty editor and a background notification

When:

- navigation opens its confirmation and the notification changes

Then:

- Keep editing stays focused and can retain the draft

<a id="playwright-card-edit-15"></a>

### PLAYWRIGHT-CARD-EDIT-15 Saving an edited card prevents repeated submission and conflicting actions

カテゴリ: `interaction`

区分: 正常系

Given:

- a valid changed card with a delayed save

When:

- save is requested twice before the response arrives

Then:

- input, cancellation and return stay disabled with one accepted write

When:

- the save response succeeds

Then:

- the edited card appears once in its deck

<a id="playwright-card-edit-16"></a>

### PLAYWRIGHT-CARD-EDIT-16 Shows tab and expanded errors while preserving saved data

カテゴリ: `interaction`

区分: 異常系

Given:

- an existing card

When:

- clear both sides and save while Back is active

Then:

- select and focus the first invalid side, with both tabs described

When:

- switch to Back

Then:

- display the Back error

When:

- expand Back

Then:

- expose the same accessible invalid field

When:

- close the expanded editor

Then:

- retain the empty draft and all saved state

<a id="playwright-card-edit-17"></a>

### PLAYWRIGHT-CARD-EDIT-17 Discards tag drafts and restores the original names on reopening

カテゴリ: `interaction`

区分: 正常系

Given:

- a saved card with two tags

When:

- rename, remove, add, and discard tag drafts

Then:

- navigation preserves saved state

When:

- reopen the card and tag editor

Then:

- restore original names

<a id="playwright-card-edit-18"></a>

### PLAYWRIGHT-CARD-EDIT-18 Keep validation and draft text across system language changes

カテゴリ: `interaction`

区分: 異常系

Given:

- updates required errors on a system language event
- updates unknown errors on a system language event
- System language, English required error, and an unsaved Japanese back

When:

- browser language changes to Japanese

Then:

- translate the existing error and keep the empty front

When:

- open the translated Back tab

Then:

- preserve the answer, route, saved Card/Deck, and study state

When:

- attempt to open Settings

Then:

- protect the unsaved draft with the translated guard

<a id="playwright-card-edit-19"></a>

### PLAYWRIGHT-CARD-EDIT-19 Retains recovery guidance on an unavailable card route /edit

カテゴリ: `interaction`

区分: 異常系

Given:

- a healthy deck and an incoming quarantined card

When:

- open the quarantined card route

Then:

- missing-card guidance retains the recovery warning

When:

- reload the route

Then:

- the prepared invalid state is still explained

When:

- choose Go home

Then:

- the healthy deck remains available with the warning

<a id="playwright-card-edit-20"></a>

### PLAYWRIGHT-CARD-EDIT-20 Shows the same errors and focus as Save changes for Control+Enter

カテゴリ: `interaction`

区分: 異常系

Given:

- both sides cleared while Back is active and focused

When:

- press Control+Enter

Then:

- focus Front and expose both required errors without persistence

<a id="playwright-card-edit-21"></a>

### PLAYWRIGHT-CARD-EDIT-21 Ignores the save shortcut during composition, in a dialog, and while saving

カテゴリ: `interaction`

区分: 正常系

Given:

- a changed Front and an external write held pending

When:

- press Control+Enter in Front `{label}`

Then:

- saving does not start

When:

- press Control+Enter in the expanded Front editor

Then:

- the dialog stays open and saving does not start

When:

- press Control+Enter twice from Front

Then:

- saving starts and locks the form

When:

- finish persistence

Then:

- list the saved content after one write

<a id="playwright-card-edit-22"></a>

### PLAYWRIGHT-CARD-EDIT-22 Shows Save changes on a phone without scrolling

カテゴリ: `render`

区分: 正常系

Given:

- the `{scenario}` form on a 375x812 screen

When:

- open the `{side}` tab

Then:

- `{submit}` is fully visible with the `{side}` input

<a id="playwright-card-edit-23"></a>

### PLAYWRIGHT-CARD-EDIT-23 Types into the added tag name at once

カテゴリ: `interaction`

区分: 正常系

Given:

- types into the added tag name after click
- types into the added tag name after Enter
- types into the added tag name after Space
- the tag editor of the `{scenario}` form

When:

- add a tag with `{press}`

Then:

- focus its empty name without an error

When:

- type without selecting the input

Then:

- enter the text as the tag name

<a id="playwright-card-edit-24"></a>

### PLAYWRIGHT-CARD-EDIT-24 Requires an added tag name after leaving it empty

カテゴリ: `interaction`

区分: 異常系

Given:

- a duplicate tag name in the tag editor on a 375x812 screen

When:

- add a tag

Then:

- focus it without an error and keep the duplicate error

When:

- leave it empty by adding another tag

Then:

- require the name that was left, but not the new one

When:

- close the tag editor and try saving

Then:

- ask for a correction without persistence

<a id="playwright-card-edit-25"></a>

### PLAYWRIGHT-CARD-EDIT-25 Keep editing dialogs open when Escape cancels an IME conversion

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps editing dialogs open for Escape while IME composition is active
- keeps editing dialogs open for Escape as Safari's IME cancellation with keyCode 229
- a saved card

When:

- open `{trigger}`, type, and press Escape `{label}`

Then:

- the dialog stays open with the text and its focus

When:

- press Escape without a conversion

Then:

- the dialog closes

<a id="playwright-card-edit-79"></a>

### PLAYWRIGHT-CARD-EDIT-79 Footnote links stay in the expanded preview while both previews are open

カテゴリ: `interaction`

区分: 正常系

Given:

- a long math answer with a footnote is open in the ordinary and the expanded preview

When:

- follow the footnote reference in the expanded preview

Then:

- the expanded preview shows the footnote

When:

- follow its backlink

Then:

- the expanded preview shows the reference again

When:

- close the expanded editor

Then:

- the ordinary preview has not moved

When:

- follow the footnote reference in the ordinary preview

Then:

- the ordinary preview shows the footnote

<a id="playwright-card-edit-81"></a>

### PLAYWRIGHT-CARD-EDIT-81 Reaches and scrolls a wide table and wide code with the keyboard in the expanded preview

カテゴリ: `interaction`

区分: 正常系

Given:

- a table and, last, a code block wider than a 390x844 screen in the focused preview of the expanded Back

When:

- press Tab and ArrowRight

Then:

- the table scrolls sideways

When:

- press Tab and ArrowRight

Then:

- the code scrolls sideways

When:

- press Tab

Then:

- focus continues to Done inside the dialog

<a id="playwright-card-edit-46"></a>

### PLAYWRIGHT-CARD-EDIT-46 Shows focus and selected tags in forced colors

カテゴリ: `interaction`

区分: 正常系

Given:

- the system's high contrast colors and the tag editor without math and raw selected

When:

- the keyboard selects math

Then:

- math shows a focus outline

When:

- focus leaves math

Then:

- math still shows a dot that unselected raw lacks

<a id="playwright-card-edit-78"></a>

### PLAYWRIGHT-CARD-EDIT-78 Keeps focus in the tag editor after deselecting a draft tag

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps focus in the tag editor after deselecting a draft tag with click
- keeps focus in the tag editor after deselecting a draft tag with Space
- a draft tag typed in the tag editor of the `{scenario}` form

When:

- deselect the draft among the tag candidates with `{action}`

Then:

- remove the draft and focus Add tag

When:

- press Escape

Then:

- close the tag editor and focus Edit tags

<a id="playwright-card-edit-85"></a>

### PLAYWRIGHT-CARD-EDIT-85 Edit the end of a long answer and save it on a small screen

カテゴリ: `interaction`

区分: 正常系

Given:

- a card with a long answer is open for editing at 320 by 568

When:

- type at the end of the expanded editor

Then:

- the text is added at the end and the editor has scrolled there

When:

- return to the form with Done

Then:

- the form holds the text and Cancel can be reached by scrolling

When:

- save the card

Then:

- the whole answer is saved and the card list opens

<a id="playwright-card-edit-76"></a>

### PLAYWRIGHT-CARD-EDIT-76 Confirm browser Back above an open editing dialog

カテゴリ: `interaction`

区分: 正常系

Given:

- confirms browser Back above the dialog opened by Expand Front
- confirms browser Back above the dialog opened by Edit tags
- an editor opened from the card list with unsaved text in an editing dialog

When:

- go back in the browser

Then:

- stay on the editor and focus Keep editing in the leave confirmation

When:

- press Tab

Then:

- focus Discard changes instead of the editing dialog

When:

- click Keep editing

Then:

- return to the unsaved text in the editing dialog

When:

- close the editing dialog

Then:

- focus its trigger and release the page scroll

When:

- reopen the editing dialog, go back, and discard changes

Then:

- return to the card list with the page scroll released and nothing saved

<a id="playwright-card-edit-77"></a>

### PLAYWRIGHT-CARD-EDIT-77 Closes without saving or announcing an update when nothing changed

カテゴリ: `interaction`

区分: 正常系

Given:

- the front of an existing card was changed and then restored

When:

- save

Then:

- show the card list without a write or a notification

<a id="playwright-card-edit-82"></a>

### PLAYWRIGHT-CARD-EDIT-82 Browser Back after a footnote jump in the preview confirms once and keeps the draft

カテゴリ: `interaction`

区分: 正常系

Given:

- an editor opened from the card list previews an unsaved math answer with a footnote

When:

- follow the footnote reference

Then:

- show the footnote without changing the address

When:

- go back in the browser

Then:

- ask about the unsaved changes

When:

- keep editing

Then:

- stay at the editor's address with the draft

When:

- go back again and discard the changes

Then:

- return to the card list

<a id="playwright-card-edit-66"></a>

### PLAYWRIGHT-CARD-EDIT-66 Leaving during a save is explained until the save fails

カテゴリ: `interaction`

区分: 異常系

Given:

- a linked account is saving an edited card with a delayed response

When:

- the user tries to leave through the header

Then:

- the confirmation says that the save continues and its result is announced

When:

- the save fails while the confirmation is open

Then:

- the confirmation warns that the unsaved changes will be lost

When:

- the user keeps editing

Then:

- the changed front remains and can be saved again

<a id="playwright-card-edit-80"></a>

### PLAYWRIGHT-CARD-EDIT-80 Reaches and scrolls a wide formula with the keyboard in the expanded preview

カテゴリ: `interaction`

区分: 正常系

Given:

- a formula wider than a 390x844 screen in the focused preview of the expanded Back

When:

- press Tab and ArrowRight

Then:

- the formula scrolls sideways

When:

- press Tab

Then:

- focus continues to Done inside the dialog

When:

- press Shift+Tab

Then:

- focus returns to the formula

<a id="playwright-card-form-27"></a>

### PLAYWRIGHT-CARD-FORM-27 Tells which tag sets the display format of the card

カテゴリ: `interaction`

区分: 正常系

Given:

- an existing card whose tags language and custom set no format

When:

- select math and then raw

Then:

- name math, the first tag that sets a format

When:

- deselect math

Then:

- name raw

When:

- change to Japanese

Then:

- translate the note

When:

- change to English and deselect raw

Then:

- show no note for the other tags
