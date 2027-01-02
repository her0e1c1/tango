# Deck Create Playwright Integration テスト仕様書

## 目的

Check creating a deck, validation and navigation after saving. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-DECK-FORM-01 | interaction | 正常系 | [Create form accepts fields and omits unused settings](#playwright-deck-form-01) |
| PLAYWRIGHT-DECK-FORM-02 | render | 正常系 | [Create form accepts fields and omits unused settings](#playwright-deck-form-02) |
| PLAYWRIGHT-DECK-CREATE-01 | interaction | 正常系 | [Save updates the real routed deck list](#playwright-deck-create-01) |
| PLAYWRIGHT-DECK-CREATE-02 | interaction | 異常系 | [Failed save retains values for retry](#playwright-deck-create-02) |
| PLAYWRIGHT-DECK-CREATE-03 | interaction | 異常系 | [Required name: language=en, input=""](#playwright-deck-create-03) |
| PLAYWRIGHT-DECK-CREATE-04 | interaction | 異常系 | [System language changes retain the draft, error relation and focus](#playwright-deck-create-04) |
| PLAYWRIGHT-DECK-CREATE-05 | interaction | 正常系 | [Creates an empty deck and restores its fields for anonymous](#playwright-deck-create-05) |
| PLAYWRIGHT-DECK-CREATE-06 | interaction | 異常系 | [Retains input after a delayed create rejection without reporting success](#playwright-deck-create-06) |
| PLAYWRIGHT-DECK-CREATE-07 | interaction | 正常系 | [Control+Enter creates the deck after IME composition ends](#playwright-deck-create-07) |
| PLAYWRIGHT-DECK-CREATE-08 | render | 正常系 | [The Deck name field border stands out dark=false](#playwright-deck-create-08) |
| PLAYWRIGHT-DECK-CREATE-52 | render | 正常系 | [Display format tells rendered Markdown from its source](#playwright-deck-create-52) |
| PLAYWRIGHT-DECK-CREATE-49 | interaction | 正常系 | [Leaving a pending creation is explained and keeps the creation running](#playwright-deck-create-49) |
| PLAYWRIGHT-DECK-CREATE-50 | interaction | 正常系 | [Completes a pending creation over an unanswered leave confirmation](#playwright-deck-create-50) |
| PLAYWRIGHT-DECK-CREATE-51 | interaction | 異常系 | [Returns to the unsaved-changes confirmation when a pending creation fails](#playwright-deck-create-51) |

<a id="playwright-deck-form-01"></a>

### PLAYWRIGHT-DECK-FORM-01 Create form accepts fields and omits unused settings

カテゴリ: `interaction`

区分: 正常系

Given:

- an empty deck creation form

When:

- name and display format are entered

Then:

- entered values remain and unused settings are absent

<a id="playwright-deck-form-02"></a>

### PLAYWRIGHT-DECK-FORM-02 Create form accepts fields and omits unused settings

カテゴリ: `render`

区分: 正常系

Given:

- an empty deck creation form

When:

- name and display format are entered

Then:

- entered values remain and unused settings are absent

<a id="playwright-deck-create-01"></a>

### PLAYWRIGHT-DECK-CREATE-01 Save updates the real routed deck list

カテゴリ: `interaction`

区分: 正常系

Given:

- a valid deck form and successful external save

When:

- valid values are saved

Then:

- the saved deck is usable alongside the untouched other deck

<a id="playwright-deck-create-02"></a>

### PLAYWRIGHT-DECK-CREATE-02 Failed save retains values for retry

カテゴリ: `interaction`

区分: 異常系

Given:

- external saving will reject

When:

- a valid draft is submitted

Then:

- a safe failure and editable values are retained

<a id="playwright-deck-create-03"></a>

### PLAYWRIGHT-DECK-CREATE-03 Required name: language=en, input=""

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

<a id="playwright-deck-create-04"></a>

### PLAYWRIGHT-DECK-CREATE-04 System language changes retain the draft, error relation and focus

カテゴリ: `interaction`

区分: 異常系

Given:

- the System language form has a visible required-name error

When:

- the browser language changes without resubmitting

Then:

- the same focused input retains its value and translated error

<a id="playwright-deck-create-05"></a>

### PLAYWRIGHT-DECK-CREATE-05 Creates an empty deck and restores its fields for anonymous

カテゴリ: `interaction`

区分: 正常系

Given:

- creates an empty deck and restores its fields for anonymous
- creates an empty deck and restores its fields for linked
- the account can create a deck with a new name and format

When:

- the user enters the name and format and confirms creation

Then:

- creation feedback accompanies exactly one empty deck

When:

- the created deck is reopened for editing

Then:

- the saved name and format are editable without legacy settings

<a id="playwright-deck-create-06"></a>

### PLAYWRIGHT-DECK-CREATE-06 Retains input after a delayed create rejection without reporting success

カテゴリ: `interaction`

区分: 異常系

Given:

- a linked account with valid deck fields and a delayed save response

When:

- creation is confirmed while the response remains pending

Then:

- no success notification or available deck appears

When:

- the save response rejects

Then:

- failure preserves the draft and permits an explicit retry

<a id="playwright-deck-create-07"></a>

### PLAYWRIGHT-DECK-CREATE-07 Control+Enter creates the deck after IME composition ends

カテゴリ: `interaction`

区分: 正常系

Given:

- Control+Enter creates the deck after IME composition ends
- Meta+Enter creates the deck after IME composition ends
- a named deck draft with focus in Deck name

When:

- press `{modifier}`+Enter `{label}`

Then:

- the draft stays unsaved

When:

- press `{modifier}`+Enter after composition

Then:

- the deck is created once and opened

<a id="playwright-deck-create-08"></a>

### PLAYWRIGHT-DECK-CREATE-08 The Deck name field border stands out dark=false

カテゴリ: `render`

区分: 正常系

Given:

- the Deck name field border stands out dark=false
- the Deck name field border stands out dark=true
- an empty deck creation form in the chosen palette

When:

- the Deck name field border is measured

Then:

- it reaches 3:1 against the form background

<a id="playwright-deck-create-52"></a>

### PLAYWRIGHT-DECK-CREATE-52 Display format tells rendered Markdown from its source

カテゴリ: `render`

区分: 正常系

Given:

- Display format tells rendered Markdown from its source: en
- Display format tells rendered Markdown from its source: ja
- a new deck, a saved deck or a selected CSV file

When:

- the display formats are listed

Then:

- one option says that it renders Markdown and math, and the markdown option says that it shows the source

<a id="playwright-deck-create-49"></a>

### PLAYWRIGHT-DECK-CREATE-49 Leaving a pending creation is explained and keeps the creation running

カテゴリ: `interaction`

区分: 正常系

Given:

- a linked account is creating a deck with a delayed response

When:

- the user tries to leave through the header

Then:

- the confirmation offers to stay or leave and says that creation is not cancelled

When:

- the user stays

Then:

- the creation form stays open with the same creation pending

When:

- the user leaves and the creation succeeds

Then:

- the deck list stays open with the new deck and without a completion message

<a id="playwright-deck-create-50"></a>

### PLAYWRIGHT-DECK-CREATE-50 Completes a pending creation over an unanswered leave confirmation

カテゴリ: `interaction`

区分: 正常系

Given:

- a leave confirmation is open during a delayed creation

When:

- the creation succeeds before the user answers

Then:

- the confirmation closes and the new deck opens with its completion message

<a id="playwright-deck-create-51"></a>

### PLAYWRIGHT-DECK-CREATE-51 Returns to the unsaved-changes confirmation when a pending creation fails

カテゴリ: `interaction`

区分: 異常系

Given:

- a leave confirmation is open during a delayed creation

When:

- the creation fails before the user answers

Then:

- the confirmation warns about losing the draft again

When:

- the user keeps editing

Then:

- the draft remains and can be submitted again
