# Card Create Playwright Integration テスト仕様書

## 目的

Check new card drafts, validation, tag selection and save outcomes. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-CARD-FORM-05 | interaction | 正常系 | [Creates both sides and a trimmed custom tag](#playwright-card-form-05) |
| PLAYWRIGHT-CARD-FORM-17 | interaction | 正常系 | [Announces the submitted creation content](#playwright-card-form-17) |
| PLAYWRIGHT-CARD-FORM-18 | interaction | 異常系 | [Retains both creation inputs after failure and retries](#playwright-card-form-18) |
| PLAYWRIGHT-CARD-FORM-19 | interaction | 正常系 | [Prevent duplicate card creation while saving](#playwright-card-form-19) |
| PLAYWRIGHT-CARD-CREATE-01 | interaction | 異常系 | [Rejects empty sides without a success toast](#playwright-card-create-01) |
| PLAYWRIGHT-CARD-CREATE-02 | interaction | 正常系 | [Previews the unsaved answer and retains the draft](#playwright-card-create-02) |
| PLAYWRIGHT-CARD-CREATE-03 | interaction | 正常系 | [Confirms dirty cancellation and discards only the draft](#playwright-card-create-03) |
| PLAYWRIGHT-CARD-CREATE-04 | interaction | 正常系 | [Cancels a clean creation without confirmation](#playwright-card-create-04) |
| PLAYWRIGHT-CARD-CREATE-05 | interaction | 正常系 | [Previews an incomplete mobile draft without saving and preserves native undo](#playwright-card-create-05) |
| PLAYWRIGHT-CARD-CREATE-06 | interaction | 正常系 | [Fits expanded editors and scopes tag candidates in create and edit](#playwright-card-create-06) |
| PLAYWRIGHT-CARD-CREATE-14 | interaction | 正常系 | [Distinguish the selected side](#playwright-card-create-14) |
| PLAYWRIGHT-CARD-CREATE-07 | interaction | 正常系 | [Keeps long creation feedback readable and returns dismiss focus to main](#playwright-card-create-07) |
| PLAYWRIGHT-CARD-CREATE-08 | interaction | 正常系 | [Completes a pending creation over an unanswered leave confirmation](#playwright-card-create-08) |
| PLAYWRIGHT-CARD-CREATE-09 | interaction | 正常系 | [Keeps the current screen after a background creation succeeds](#playwright-card-create-09) |
| PLAYWRIGHT-CARD-CREATE-10 | interaction | 異常系 | [Retains a pending leave dialog through rejection and retry](#playwright-card-create-10) |
| PLAYWRIGHT-CARD-CREATE-11 | interaction | 異常系 | [A rejected background creation announces failure on the current screen](#playwright-card-create-11) |
| PLAYWRIGHT-CARD-CREATE-12 | interaction | 正常系 | [Select existing tags and add new tags](#playwright-card-create-12) |
| PLAYWRIGHT-CARD-CREATE-13 | interaction | 正常系 | [Save with the platform keyboard shortcut](#playwright-card-create-13) |
| PLAYWRIGHT-CARD-CREATE-15 | render | 正常系 | [Shows Create card on a phone without scrolling](#playwright-card-create-15) |
| PLAYWRIGHT-CARD-CREATE-16 | interaction | 正常系 | [Types into the added tag name at once](#playwright-card-create-16) |
| PLAYWRIGHT-CARD-CREATE-17 | interaction | 異常系 | [Locks the Card inputs while saving and unlocks them after a failure](#playwright-card-create-17) |
| PLAYWRIGHT-CARD-CREATE-40 | interaction | 正常系 | [Enter on a tag candidate neither validates nor creates the card](#playwright-card-create-40) |
| PLAYWRIGHT-CARD-CREATE-41 | interaction | 正常系 | [Previews an unsaved front after adding the math tag and preserves native undo](#playwright-card-create-41) |
| PLAYWRIGHT-CARD-CREATE-38 | interaction | 正常系 | [Tell that both sides are required before saving](#playwright-card-create-38) |
| PLAYWRIGHT-CARD-CREATE-39 | interaction | 正常系 | [Keeps focus in the tag editor after deselecting a draft tag](#playwright-card-create-39) |

<a id="playwright-card-form-05"></a>

### PLAYWRIGHT-CARD-FORM-05 Creates both sides and a trimmed custom tag

カテゴリ: `interaction`

区分: 正常系

Given:

- an empty target deck

When:

- enter both sides and remove then re-add an unblurred tag

Then:

- the selected tag row is removed

When:

- add the tag and create the card

Then:

- save once, announce success, and read the card in the target deck

<a id="playwright-card-form-17"></a>

### PLAYWRIGHT-CARD-FORM-17 Announces the submitted creation content

カテゴリ: `interaction`

区分: 正常系

Given:

- a ready card creation screen

When:

- create the entered content

Then:

- the external write contains both sides and the success is announced

<a id="playwright-card-form-18"></a>

### PLAYWRIGHT-CARD-FORM-18 Retains both creation inputs after failure and retries

カテゴリ: `interaction`

区分: 異常系

Given:

- a rejected first external write

When:

- create a card

Then:

- show the failure and retain both inputs

When:

- explicitly retry

Then:

- show one created card and success

<a id="playwright-card-form-19"></a>

### PLAYWRIGHT-CARD-FORM-19 Prevent duplicate card creation while saving

カテゴリ: `interaction`

区分: 正常系

Given:

- suppresses duplicate creation during immediate
- suppresses duplicate creation during validation
- suppresses duplicate creation during persistence
- a controlled creation stage

When:

- repeatedly submit both entered sides

Then:

- disable repeated input without duplicate writes

When:

- complete the controlled operation

Then:

- exactly one external creation completes and submission becomes available

Given:

- creates one card after a pending Page submission
- a Page with pending persistence

When:

- double click Create card

Then:

- creation is disabled

When:

- persistence completes

Then:

- one card is listed and a new creation is enabled

<a id="playwright-card-create-01"></a>

### PLAYWRIGHT-CARD-CREATE-01 Rejects empty sides without a success toast

カテゴリ: `interaction`

区分: 異常系

Given:

- empty card creation

When:

- submit no values

Then:

- show required validation without a write or success

<a id="playwright-card-create-02"></a>

### PLAYWRIGHT-CARD-CREATE-02 Previews the unsaved answer and retains the draft

カテゴリ: `interaction`

区分: 正常系

Given:

- an unsaved math answer

When:

- open answer preview

Then:

- render bold and math

When:

- hide preview

Then:

- preserve the unsaved input without creating a card

<a id="playwright-card-create-03"></a>

### PLAYWRIGHT-CARD-CREATE-03 Confirms dirty cancellation and discards only the draft

カテゴリ: `interaction`

区分: 正常系

Given:

- a changed creation form

When:

- cancel and Keep editing

Then:

- retain the front draft

When:

- cancel and discard changes

Then:

- return to the target deck without creating

<a id="playwright-card-create-04"></a>

### PLAYWRIGHT-CARD-CREATE-04 Cancels a clean creation without confirmation

カテゴリ: `interaction`

区分: 正常系

Given:

- an unchanged creation form

When:

- cancel

Then:

- return directly to the target deck

<a id="playwright-card-create-05"></a>

### PLAYWRIGHT-CARD-CREATE-05 Previews an incomplete mobile draft without saving and preserves native undo

カテゴリ: `interaction`

区分: 正常系

Given:

- an incomplete anonymous creation at mobile width

When:

- enter multiline back text and preview with Enter

Then:

- preserve both text lines

When:

- close with Enter

Then:

- restore preview trigger focus

When:

- type, open and close preview, and undo

Then:

- native undo restores empty input

When:

- enter math, add its tag and preview

Then:

- show strong, math, and table

When:

- expand, change the answer, and preview using Enter

Then:

- show the expanded draft

When:

- close expanded editing with Escape

Then:

- synchronize inline draft and preview without errors, navigation, or saved changes

<a id="playwright-card-create-06"></a>

### PLAYWRIGHT-CARD-CREATE-06 Fits expanded editors and scopes tag candidates in create and edit

カテゴリ: `interaction`

区分: 正常系

Given:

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

<a id="playwright-card-create-14"></a>

### PLAYWRIGHT-CARD-CREATE-14 Distinguish the selected side

カテゴリ: `interaction`

区分: 正常系

Given:

- the selected Front side stands out from the unselected Back dark=false
- the selected Front side stands out from the unselected Back dark=true
- an empty card form in the chosen palette with Front selected

When:

- the Front and Back sides are measured

Then:

- only the selected Front edge stands out from the unselected side's background

<a id="playwright-card-create-07"></a>

### PLAYWRIGHT-CARD-CREATE-07 Keeps long creation feedback readable and returns dismiss focus to main

カテゴリ: `interaction`

区分: 正常系

Given:

- an anonymous creation form at 360 by 640 with notification time controlled

When:

- enter a 1748-character front and a valid back and create the Card

Then:

- the toast, message, and dismiss control fit the viewport with at most three visible lines

When:

- reach Dismiss with the pointer and keyboard

Then:

- show a visible keyboard focus indicator

When:

- dismiss with Enter

Then:

- remove the notification and focus the persistent main content

When:

- inspect the created Card

Then:

- preserve full Card content independently of the toast preview

When:

- show the front of the created Card

Then:

- the whole front is readable in the dialog

<a id="playwright-card-create-08"></a>

### PLAYWRIGHT-CARD-CREATE-08 Completes a pending creation over an unanswered leave confirmation

カテゴリ: `interaction`

区分: 正常系

Given:

- a pending creation

When:

- attempt Header departure

Then:

- explain that leaving does not cancel the creation and reports only a failure

When:

- stay on the page

Then:

- retain the pending draft and route

When:

- attempt Header departure again without answering

Then:

- retain the unanswered leave confirmation

When:

- receive the successful external response

Then:

- close confirmation, show the saved card once, and announce success

<a id="playwright-card-create-09"></a>

### PLAYWRIGHT-CARD-CREATE-09 Keeps the current screen after a background creation succeeds

カテゴリ: `interaction`

区分: 正常系

Given:

- a pending creation

When:

- explicitly leave the pending form

Then:

- reach Deck list

When:

- complete the background external response

Then:

- retain the current route without stale creation feedback

When:

- open the target deck

Then:

- the completed card is available once

<a id="playwright-card-create-10"></a>

### PLAYWRIGHT-CARD-CREATE-10 Retains a pending leave dialog through rejection and retry

カテゴリ: `interaction`

区分: 異常系

Given:

- both creation sides with a held first response

When:

- initiate saving then open Header leave confirmation

Then:

- show the unanswered confirmation

When:

- reject the pending external write

Then:

- keep the confirmation and show failure without success navigation

When:

- Keep editing

Then:

- retain both inputs

When:

- retry

Then:

- show one created card and success

<a id="playwright-card-create-11"></a>

### PLAYWRIGHT-CARD-CREATE-11 A rejected background creation announces failure on the current screen

カテゴリ: `interaction`

区分: 異常系

Given:

- a valid card creation is waiting for persistence

When:

- the user leaves and the original request is rejected

Then:

- failure is announced without reopening the old editor or retaining a rejected card

<a id="playwright-card-create-12"></a>

### PLAYWRIGHT-CARD-CREATE-12 Select existing tags and add new tags

カテゴリ: `interaction`

区分: 正常系

Given:

- creates with deck-scoped tags tagged=false new=false
- creates with deck-scoped tags tagged=false new=true
- creates with deck-scoped tags tagged=true new=false
- creates with deck-scoped tags tagged=true new=true
- a new card and the specified candidate availability

When:

- existing candidates and a whitespace-padded custom tag are selected

Then:

- creation preserves candidate values and appends the trimmed custom value

<a id="playwright-card-create-13"></a>

### PLAYWRIGHT-CARD-CREATE-13 Save with the platform keyboard shortcut

カテゴリ: `interaction`

区分: 正常系

Given:

- creates once with a held Control+Enter from Back
- creates once with a held Meta+Enter from Back
- Front entered and Back focused with one line

When:

- press plain Enter and type a second line

Then:

- Back gains a line without creating the card

When:

- hold `{modifier}`+Enter so Enter repeats

Then:

- create the card once and announce it

<a id="playwright-card-create-15"></a>

### PLAYWRIGHT-CARD-CREATE-15 Shows Create card on a phone without scrolling

カテゴリ: `render`

区分: 正常系

Given:

- the `{scenario}` form on a 375x812 screen

When:

- open the `{side}` tab

Then:

- `{submit}` is fully visible with the `{side}` input

<a id="playwright-card-create-16"></a>

### PLAYWRIGHT-CARD-CREATE-16 Types into the added tag name at once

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

<a id="playwright-card-create-17"></a>

### PLAYWRIGHT-CARD-CREATE-17 Locks the Card inputs while saving and unlocks them after a failure

カテゴリ: `interaction`

区分: 異常系

Given:

- both sides are entered

When:

- the Card is submitted and its save is still pending

Then:

- the entered values stay and neither text nor tags can be changed

When:

- the save fails

Then:

- the same values can be edited again

When:

- the back is corrected and the Card is submitted again

Then:

- the corrected Card is created

<a id="playwright-card-create-40"></a>

### PLAYWRIGHT-CARD-CREATE-40 Enter on a tag candidate neither validates nor creates the card

カテゴリ: `interaction`

区分: 正常系

Given:

- the tag editor is open over an empty new card

When:

- press Enter on a tag candidate

Then:

- the candidate keeps its focus and stays unselected

When:

- select it with Space and close the tag editor with Escape

Then:

- focus Edit tags without a validation error

When:

- create the empty card

Then:

- focus the invalid front

When:

- fill both sides and press Enter on the tag candidate again

Then:

- the candidate keeps its focus and stays selected

When:

- close the tag editor and create the card

Then:

- create it once with the selected tag

<a id="playwright-card-create-41"></a>

### PLAYWRIGHT-CARD-CREATE-41 Previews an unsaved front after adding the math tag and preserves native undo

カテゴリ: `interaction`

区分: 正常系

Given:

- a new card in a raw deck, which offers no front preview

When:

- add the math tag

Then:

- offer the front preview

When:

- type, open and close the preview, and undo

Then:

- native undo restores the empty input

When:

- enter a formula and preview it

Then:

- show the formula without an error or a saved card

<a id="playwright-card-create-38"></a>

### PLAYWRIGHT-CARD-CREATE-38 Tell that both sides are required before saving

カテゴリ: `interaction`

区分: 正常系

Given:

- both sides are marked as required in en
- both sides are marked as required in ja
- an empty card form in English or Japanese

When:

- Front is open and nothing has been saved

Then:

- both tabs show that their side is required and the Front field exposes it

When:

- Back is opened

Then:

- the Back field exposes that it is required without an error

When:

- the Back field is expanded

Then:

- the expanded field exposes that it is required without an error

<a id="playwright-card-create-39"></a>

### PLAYWRIGHT-CARD-CREATE-39 Keeps focus in the tag editor after deselecting a draft tag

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
