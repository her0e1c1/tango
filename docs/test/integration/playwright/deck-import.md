# Deck Import Playwright Integration テスト仕様書

## 目的

Check file and example previews, validation, accessible controls, saving and retry. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-IMPORT-01 | render | 正常系 | [Initial import and on-demand CSV guidance](#playwright-import-01) |
| PLAYWRIGHT-IMPORT-02 | interaction | 正常系 | [File selection parses the four-column CSV into a preview](#playwright-import-02) |
| PLAYWRIGHT-IMPORT-03 | interaction | 異常系 | [Invalid CSV diagnostics are Japanese and cannot be confirmed](#playwright-import-03) |
| PLAYWRIGHT-IMPORT-04 | interaction | 異常系 | [Show safe Japanese preview errors](#playwright-import-04) |
| PLAYWRIGHT-IMPORT-05 | interaction | 異常系 | [Translate diagnostics without changing user content](#playwright-import-05) |
| PLAYWRIGHT-IMPORT-06 | interaction | 正常系 | [Initial import and on-demand CSV guidance](#playwright-import-06) |
| PLAYWRIGHT-IMPORT-07 | render | 正常系 | [An import from an earlier visit keeps selection locked](#playwright-import-07) |
| PLAYWRIGHT-IMPORT-08 | interaction | 正常系 | [Try the selected example](#playwright-import-08) |
| PLAYWRIGHT-IMPORT-09 | interaction | 正常系 | [A replacement file does not mix with the old preview](#playwright-import-09) |
| PLAYWRIGHT-IMPORT-10 | interaction | 正常系 | [Separate preview from final confirmation](#playwright-import-10) |
| PLAYWRIGHT-IMPORT-11 | interaction | 異常系 | [A missing key blocks the entire partly valid CSV](#playwright-import-11) |
| PLAYWRIGHT-IMPORT-12 | interaction | 異常系 | [A file read failure recovers through a new selection](#playwright-import-12) |
| PLAYWRIGHT-DECK-IMPORT-01 | interaction | 正常系 | [Preview a file with the keyboard before saving](#playwright-deck-import-01) |
| PLAYWRIGHT-DECK-IMPORT-02 | interaction | 正常系 | [Keep the import screen unchanged when cancelling file selection](#playwright-deck-import-02) |
| PLAYWRIGHT-DECK-IMPORT-03 | interaction | 正常系 | [Export every example as CSV](#playwright-deck-import-03) |
| PLAYWRIGHT-DECK-IMPORT-04 | interaction | 正常系 | [Require confirmation before saving an example](#playwright-deck-import-04) |
| PLAYWRIGHT-DECK-IMPORT-05 | interaction | 正常系 | [Import CSV and example decks with accurate counts](#playwright-deck-import-05) |
| PLAYWRIGHT-DECK-IMPORT-06 | interaction | 正常系 | [Treat repeated selections as separate decks](#playwright-deck-import-06) |
| PLAYWRIGHT-DECK-IMPORT-07 | interaction | 正常系 / 異常系 | [Invalidate a selection when the account changes](#playwright-deck-import-07) |
| PLAYWRIGHT-DECK-IMPORT-08 | interaction | 異常系 | [Reject invalid UTF-8 and recheck a corrected file of the same name](#playwright-deck-import-08) |
| PLAYWRIGHT-DECK-IMPORT-09 | interaction | 異常系 | [Reports logical record numbers and original column values](#playwright-deck-import-09) |
| PLAYWRIGHT-DECK-IMPORT-10 | interaction | 異常系 | [Preserve logical record numbers and values in quoting errors](#playwright-deck-import-10) |
| PLAYWRIGHT-DECK-IMPORT-11 | interaction | 異常系 | [Treats a whitespace-only file as a whole-file failure](#playwright-deck-import-11) |
| PLAYWRIGHT-DECK-IMPORT-12 | interaction | 異常系 | [Retry the same preview after a failed save](#playwright-deck-import-12) |
| PLAYWRIGHT-DECK-IMPORT-13 | interaction | 異常系 | [Reject the entire CSV when required columns are invalid](#playwright-deck-import-13) |
| PLAYWRIGHT-DECK-IMPORT-14 | interaction | 異常系 | [Keep CSV diagnostics and input across system language changes](#playwright-deck-import-14) |
| PLAYWRIGHT-DECK-IMPORT-15 | interaction | 正常系 | [System language changes retain valid unsaved CSV content](#playwright-deck-import-15) |
| PLAYWRIGHT-DECK-IMPORT-16 | interaction | 異常系 | [Preserve retry data and notification deadlines during language changes](#playwright-deck-import-16) |
| PLAYWRIGHT-DECK-IMPORT-17 | interaction | 正常系 | [A pending CSV import stays locked across departure and reentry without stale navigation](#playwright-deck-import-17) |
| PLAYWRIGHT-DECK-IMPORT-18 | interaction | 正常系 | [Review import suggests the file name and saves the edited name and format](#playwright-deck-import-18) |
| PLAYWRIGHT-DECK-IMPORT-19 | interaction | 異常系 | [Reject whitespace-only deck names consistently](#playwright-deck-import-19) |
| PLAYWRIGHT-DECK-IMPORT-20 | interaction | 異常系 | [A retry after a failed save keeps the entered name and format](#playwright-deck-import-20) |
| PLAYWRIGHT-DECK-IMPORT-21 | interaction | 正常系 | [Suggest the original deck name for each example](#playwright-deck-import-21) |
| PLAYWRIGHT-DECK-IMPORT-22 | interaction | 正常系 | [The card preview follows the chosen display format](#playwright-deck-import-22) |
| PLAYWRIGHT-DECK-IMPORT-23 | interaction | 正常系 | [Ignore terminal newlines and omit zero counts](#playwright-deck-import-23) |
| PLAYWRIGHT-DECK-IMPORT-25 | render | 正常系 | [Distinguish the file input border from the background](#playwright-deck-import-25) |
| PLAYWRIGHT-DECK-IMPORT-24 | render | 正常系 | [Make the selected filename readable and offer one replacement action](#playwright-deck-import-24) |
| PLAYWRIGHT-DECK-IMPORT-26 | render | 正常系 | [Confirm import from anywhere in a long preview](#playwright-deck-import-26) |
| PLAYWRIGHT-DECK-IMPORT-27 | interaction | 異常系 | [Reject a row that cannot fit in one Card document before saving](#playwright-deck-import-27) |
| PLAYWRIGHT-DECK-IMPORT-28 | interaction | 正常系 | [Leaving before importing keeps the edited name and format](#playwright-deck-import-28) |
| PLAYWRIGHT-DECK-IMPORT-29 | interaction | 正常系 | [Changing the import step moves the focus to its heading](#playwright-deck-import-29) |
| PLAYWRIGHT-DECK-IMPORT-30 | interaction | 正常系 | [The browser confirms closing the tab until a pending import finishes](#playwright-deck-import-30) |
| PLAYWRIGHT-DECK-IMPORT-31 | interaction | 正常系 | [Show examples in the display language and keep imported ones as added](#playwright-deck-import-31) |
| PLAYWRIGHT-DECK-IMPORT-35 | interaction | 正常系 | [A large file's card counts group their digits](#playwright-deck-import-35) |
| PLAYWRIGHT-DECK-IMPORT-36 | interaction | 正常系 | [An Arabic card reads from right to left in the preview and in the card list](#playwright-deck-import-36) |
| PLAYWRIGHT-DECK-IMPORT-37 | interaction | 正常系 | [Arabic Markdown reads from right to left while formulas and code do not](#playwright-deck-import-37) |

<a id="playwright-import-01"></a>

### PLAYWRIGHT-IMPORT-01 Initial import and on-demand CSV guidance

カテゴリ: `render`

区分: 正常系

Given:

- no file is selected

When:

- the initial import screen is displayed

Then:

- upload is available without destination or preview

When:

- CSV format is expanded

Then:

- guidance appears without starting a preview

<a id="playwright-import-02"></a>

### PLAYWRIGHT-IMPORT-02 File selection parses the four-column CSV into a preview

カテゴリ: `interaction`

区分: 正常系

Given:

- a CSV file and no preview or destination radio

When:

- the file is selected

Then:

- real parsing exposes the answer and valid row count

<a id="playwright-import-03"></a>

### PLAYWRIGHT-IMPORT-03 Invalid CSV diagnostics are Japanese and cannot be confirmed

カテゴリ: `interaction`

区分: 異常系

Given:

- Japanese import and a three-column CSV

When:

- the invalid file is selected

Then:

- diagnostics, valid count and document language are Japanese

<a id="playwright-import-04"></a>

### PLAYWRIGHT-IMPORT-04 Show safe Japanese preview errors

カテゴリ: `interaction`

区分: 異常系

Given:

- Safe file preparation failure is translated: authentication
- Safe file preparation failure is translated: account-changed
- Safe file preparation failure is translated: permission
- Safe file preparation failure is translated: network
- Safe file preparation failure is translated: storage
- Safe file preparation failure is translated: unknown
- the external file read fails with the specified cause

When:

- the file is selected

Then:

- safe English text is displayed

When:

- language changes to Japanese

Then:

- cause-specific Japanese text hides internal diagnostics and allows selection

<a id="playwright-import-05"></a>

### PLAYWRIGHT-IMPORT-05 Translate diagnostics without changing user content

カテゴリ: `interaction`

区分: 異常系

Given:

- Parsed diagnostic translation preserves user content: duplicate
- Parsed diagnostic translation preserves user content: columns
- Parsed diagnostic translation preserves user content: empty
- Parsed diagnostic translation preserves user content: quotes
- Parsed diagnostic translation preserves user content: unknown
- an invalid file or an unknown parser diagnostic

When:

- the file is parsed

Then:

- its safe English diagnostic is shown

When:

- language changes to Japanese

Then:

- translated diagnostics retain original user strings

Given:

- A combined diagnostic list translates every safe message and retains user context
- all known parser diagnostic categories and an unknown category

When:

- language changes to Japanese

Then:

- all translated messages and the original context appear without internals

<a id="playwright-import-06"></a>

### PLAYWRIGHT-IMPORT-06 Initial import and on-demand CSV guidance

カテゴリ: `interaction`

区分: 正常系

Given:

- no file is selected

When:

- the initial import screen is displayed

Then:

- upload is available without destination or preview

When:

- CSV format is expanded

Then:

- guidance appears without starting a preview

<a id="playwright-import-07"></a>

### PLAYWRIGHT-IMPORT-07 An import from an earlier visit keeps selection locked

カテゴリ: `render`

区分: 正常系

Given:

- a previously accepted import is pending

When:

- the import page is displayed again

Then:

- file and example selection stay disabled without a destination group

<a id="playwright-import-08"></a>

### PLAYWRIGHT-IMPORT-08 Try the selected example

カテゴリ: `interaction`

区分: 正常系

Given:

- Example selection, keyboard download and real CSV parsing: Basic
- Example selection, keyboard download and real CSV parsing: Math
- Example selection, keyboard download and real CSV parsing: Markdown
- Example selection, keyboard download and real CSV parsing: Sample deck
- available import examples

When:

- the example is selected and Download CSV is reached by Tab

Then:

- keyboard activation requests the selected example's CSV

When:

- Try this example is selected

Then:

- its parsed content and enabled Add are shown without saving

<a id="playwright-import-09"></a>

### PLAYWRIGHT-IMPORT-09 A replacement file does not mix with the old preview

カテゴリ: `interaction`

区分: 正常系

Given:

- the first file's preview

When:

- choosing again selects a differently named CSV

Then:

- only replacement values are shown

<a id="playwright-import-10"></a>

### PLAYWRIGHT-IMPORT-10 Separate preview from final confirmation

カテゴリ: `interaction`

区分: 正常系

Given:

- Preview, choose again and confirmed import are separate operations
- a valid CSV after one blank line

When:

- the CSV is selected

Then:

- both sides, key and skipped count appear before any save

When:

- choosing a different source

Then:

- preview clears without importing or announcing success

When:

- the CSV is reselected and explicitly added

Then:

- the imported deck's card list and completion notification appear

Given:

- Explicit confirmation holds selection until import completes
- creation I/O remains pending until released

When:

- a CSV is selected

Then:

- preview preparation alone does not save

When:

- Add is explicitly selected

Then:

- import is pending and file selection is disabled

When:

- creation I/O finishes

Then:

- the real route opens the new deck's card list

<a id="playwright-import-11"></a>

### PLAYWRIGHT-IMPORT-11 A missing key blocks the entire partly valid CSV

カテゴリ: `interaction`

区分: 異常系

Given:

- one valid row, a blank row and an invalid third row

When:

- the CSV is selected

Then:

- row-specific diagnostic and valid count are shown with Add disabled

<a id="playwright-import-12"></a>

### PLAYWRIGHT-IMPORT-12 A file read failure recovers through a new selection

カテゴリ: `interaction`

区分: 異常系

Given:

- the next file read will fail

When:

- the unreadable file is selected

Then:

- a safe error keeps all selection operations available

When:

- a readable file is selected

Then:

- the new content is previewed

<a id="playwright-deck-import-01"></a>

### PLAYWRIGHT-DECK-IMPORT-01 Preview a file with the keyboard before saving

カテゴリ: `interaction`

区分: 正常系

Given:

- native upload retains keyboard focus and unsaved preview at 375px dark=false
- native upload retains keyboard focus and unsaved preview at 375px dark=true
- native upload retains keyboard focus and unsaved preview at 1280px dark=false
- native upload retains keyboard focus and unsaved preview at 1280px dark=true
- the import screen at the selected size and theme

When:

- keyboard focus moves between upload and the next control

Then:

- upload has a visible focus outline that clears when focus moves away

When:

- valid content is selected

Then:

- both card sides and a confirmable preview are available before saving

Given:

- Upload focus outline and preview use normal keyboard order
- upload is focused on the import page

When:

- keyboard focus moves away, back and away again
- a valid two-card CSV is selected

Then:

- name, valid count and both sides appear without any save request

<a id="playwright-deck-import-02"></a>

### PLAYWRIGHT-DECK-IMPORT-02 Keep the import screen unchanged when cancelling file selection

カテゴリ: `interaction`

区分: 正常系

Given:

- cancelling the file picker keeps the screen ready after choosing again
- cancelling the file picker keeps diagnostics
- a rejected CSV shows its error, or Choose file or example has left a valid preview

When:

- the native file selection is cancelled

Then:

- the screen is unchanged, a file can still be chosen, and nothing is saved

<a id="playwright-deck-import-03"></a>

### PLAYWRIGHT-DECK-IMPORT-03 Export every example as CSV

カテゴリ: `interaction`

区分: 正常系

Given:

- Full example selection and import: Basic, anonymous
- Full example selection and import: Basic, linked
- Full example selection and import: Math, anonymous
- Full example selection and import: Math, linked
- Full example selection and import: Markdown, anonymous
- Full example selection and import: Markdown, linked
- Full example selection and import: Sample deck, anonymous
- Full example selection and import: Sample deck, linked
- the selected account can preview built-in examples

When:

- the example's source is opened and downloaded

Then:

- download and displayed source preserve each documented field

When:

- the example is previewed

Then:

- all previewed rows retain both sides and keys before saving

When:

- choosing again and reopening the same example

Then:

- re-previewing retains the key without creating a deck

When:

- Add explicitly confirms the example import

Then:

- the imported deck and every card field are available through the real store and route

<a id="playwright-deck-import-04"></a>

### PLAYWRIGHT-DECK-IMPORT-04 Require confirmation before saving an example

カテゴリ: `interaction`

区分: 正常系

Given:

- previews and repeatedly imports CSV as separate decks
- previews and repeatedly imports Basic as separate decks
- previews and repeatedly imports Math as separate decks
- previews and repeatedly imports Markdown as separate decks
- previews and repeatedly imports Sample deck as separate decks
- the selected source has not been imported

When:

- the source is selected for import `{attempt}`

Then:

- the complete preview is available before any new save

When:

- the preview is explicitly confirmed

Then:

- the new deck is added without replacing earlier imports and its card list opens

When:

- the browser goes back from the second import

Then:

- the deck list opens instead of an emptied import page

<a id="playwright-deck-import-05"></a>

### PLAYWRIGHT-DECK-IMPORT-05 Import CSV and example decks with accurate counts

カテゴリ: `interaction`

区分: 正常系

Given:

- imports CSV fields and exposes the result for anonymous
- imports CSV fields and exposes the result for linked
- a valid CSV containing Japanese, quotes, a newline, two tags and a literal replacement character

When:

- the user confirms the reviewed import

Then:

- the new deck's card list opens with the imported count and complete card content

Given:

- Full example selection and import: Basic, anonymous
- Full example selection and import: Basic, linked
- Full example selection and import: Math, anonymous
- Full example selection and import: Math, linked
- Full example selection and import: Markdown, anonymous
- Full example selection and import: Markdown, linked
- Full example selection and import: Sample deck, anonymous
- Full example selection and import: Sample deck, linked
- the selected account can preview built-in examples

When:

- the example's source is opened and downloaded

Then:

- download and displayed source preserve each documented field

When:

- the example is previewed

Then:

- all previewed rows retain both sides and keys before saving

When:

- choosing again and reopening the same example

Then:

- re-previewing retains the key without creating a deck

When:

- Add explicitly confirms the example import

Then:

- the imported deck and every card field are available through the real store and route

<a id="playwright-deck-import-06"></a>

### PLAYWRIGHT-DECK-IMPORT-06 Treat repeated selections as separate decks

カテゴリ: `interaction`

区分: 正常系

Given:

- previews and repeatedly imports CSV as separate decks
- previews and repeatedly imports Basic as separate decks
- previews and repeatedly imports Math as separate decks
- previews and repeatedly imports Markdown as separate decks
- previews and repeatedly imports Sample deck as separate decks
- the selected source has not been imported

When:

- the source is selected for import `{attempt}`

Then:

- the complete preview is available before any new save

When:

- the preview is explicitly confirmed

Then:

- the new deck is added without replacing earlier imports and its card list opens

When:

- the browser goes back from the second import

Then:

- the deck list opens instead of an emptied import page

<a id="playwright-deck-import-07"></a>

### PLAYWRIGHT-DECK-IMPORT-07 Invalidate a selection when the account changes

カテゴリ: `interaction`

区分: 正常系 / 異常系

Given:

- account changes discard the old selection while reading=false
- account changes discard the old selection while reading=true
- a linked account selects an example or a delayed CSV read

When:

- another account becomes active and the old read completes

Then:

- previous content cannot be confirmed and new selection remains available

Given:

- an account round trip discards an old success read without replacing a newer selection
- an account round trip discards an old failure read without replacing a newer selection
- account A has a pending CSV read

When:

- the account changes to B and back to A before the old read settles

Then:

- the obsolete read no longer locks selection or permits confirmation

When:

- a newer CSV is selected before the old response succeeds or fails

Then:

- the newer preview survives and only its content can be imported

Given:

- clears the previous account's preview after a pending Deck write fails
- clears the previous account's preview after a pending Card write fails
- account A is importing a CSV while its Deck or Card write is pending

When:

- account B becomes active before the old write rejects

Then:

- the previous preview disappears and the new account can choose a source without a stale notification

When:

- account B selects and confirms its own CSV

Then:

- the completed Deck contains account B's selected content

<a id="playwright-deck-import-08"></a>

### PLAYWRIGHT-DECK-IMPORT-08 Reject invalid UTF-8 and recheck a corrected file of the same name

カテゴリ: `interaction`

区分: 異常系

Given:

- invalid UTF-8 explains recovery in Japanese without retaining an earlier preview
- a Japanese import screen with an earlier valid file

When:

- that file is replaced by invalid UTF-8

Then:

- UTF-8 guidance replaces the old content and confirmation

Given:

- Same-path invalid UTF-8 can be selected repeatedly and corrected
- a file with invalid UTF-8 bytes

When:

- an earlier valid two-card CSV is previewed

Then:

- the previous file has two valid cards and an enabled import action

When:

- the previous selection is replaced with invalid UTF-8

Then:

- encoding errors remove the earlier preview and every Add action

When:

- the failed preview is left

Then:

- no deck or card was added

When:

- import is opened again

Then:

- preparation still has not started a save

When:

- the same invalid path is selected

Then:

- UTF-8 guidance appears, the native picker resets and cancelling it keeps the guidance

When:

- the same file is corrected

Then:

- the corrected preview is available

When:

- the same file is replaced with a missing unique key

Then:

- validation blocks the invalid content

When:

- the same file is corrected again

Then:

- latest contents replace stale errors and no save has started

<a id="playwright-deck-import-09"></a>

### PLAYWRIGHT-DECK-IMPORT-09 Reports logical record numbers and original column values

カテゴリ: `interaction`

区分: 異常系

Given:

- multiline CSV with an empty record, a short record and duplicate whitespace fields

When:

- the CSV is parsed

Then:

- diagnostics retain logical positions and unnormalized input while blocking all saves

<a id="playwright-deck-import-10"></a>

### PLAYWRIGHT-DECK-IMPORT-10 Preserve logical record numbers and values in quoting errors

カテゴリ: `interaction`

区分: 異常系

Given:

- reports an invalid quote in logical record three for "\"unterminated"
- reports an invalid quote in logical record three for "\"bad\"tail,back,,key"
- a valid multiline record and a blank record precede an invalid quoted record

When:

- the CSV is selected

Then:

- record three is rejected and confirmation stays disabled

<a id="playwright-deck-import-11"></a>

### PLAYWRIGHT-DECK-IMPORT-11 Treats a whitespace-only file as a whole-file failure

カテゴリ: `interaction`

区分: 異常系

Given:

- an import screen with no pending writes

When:

- a file containing three spaces is selected

Then:

- an empty-file error has no record number or original columns

<a id="playwright-deck-import-12"></a>

### PLAYWRIGHT-DECK-IMPORT-12 Retry the same preview after a failed save

カテゴリ: `interaction`

区分: 異常系

Given:

- retries a partly saved CSV using the same import identity
- retries a partly saved example using the same import identity
- valid content whose first card save partially succeeds and rejects

When:

- import is confirmed and the first response fails

Then:

- the same preview remains available without success navigation

When:

- the user explicitly retries the retained preview

Then:

- the final result reuses the deck, contains each key once and opens its card list

<a id="playwright-deck-import-13"></a>

### PLAYWRIGHT-DECK-IMPORT-13 Reject the entire CSV when required columns are invalid

カテゴリ: `interaction`

区分: 異常系

Given:

- Invalid CSV blocks all writes: blank key
- Invalid CSV blocks all writes: three columns
- a valid first row and invalid second row

When:

- the CSV is selected

Then:

- row diagnostics disable Add without saving the valid part

<a id="playwright-deck-import-14"></a>

### PLAYWRIGHT-DECK-IMPORT-14 Keep CSV diagnostics and input across system language changes

カテゴリ: `interaction`

区分: 異常系

Given:

- System language retains original diagnostic context for import-all-diagnostics
- System language retains original diagnostic context for import-unknown-diagnostic
- cached diagnostics and original user input under System language

When:

- browser language switches to Japanese

Then:

- safe translated diagnostics preserve the same context and invalid status

Given:

- Cached CSV diagnostics follow System language without rereading
- a CSV preview with cached English diagnostics and user context

When:

- the browser language changes and accidental file rereads are rejected

Then:

- diagnostics translate with the same preview, order and original user input

<a id="playwright-deck-import-15"></a>

### PLAYWRIGHT-DECK-IMPORT-15 System language changes retain valid unsaved CSV content

カテゴリ: `interaction`

区分: 正常系

Given:

- a valid English preview under System language

When:

- the browser language changes to Japanese

Then:

- the same selected data remains confirmable without any save

<a id="playwright-deck-import-16"></a>

### PLAYWRIGHT-DECK-IMPORT-16 Preserve retry data and notification deadlines during language changes

カテゴリ: `interaction`

区分: 異常系

Given:

- System language updates safe authentication failure without extending its toast
- System language updates safe permission failure without extending its toast
- System language updates safe network failure without extending its toast
- System language updates safe storage failure without extending its toast
- System language updates safe storage-write failure without extending its toast
- System language updates safe unknown failure without extending its toast
- a confirmed preview whose save fails for the selected cause

When:

- half the notification duration passes and browser language becomes Japanese

Then:

- cause-specific guidance and retry input are translated safely without resetting the timer

When:

- the unchanged preview is explicitly retried

Then:

- the original content is imported successfully

<a id="playwright-deck-import-17"></a>

### PLAYWRIGHT-DECK-IMPORT-17 A pending CSV import stays locked across departure and reentry without stale navigation

カテゴリ: `interaction`

区分: 正常系

Given:

- a pending CSV import stays locked across departure and reentry without stale navigation
- a pending Basic import stays locked across departure and reentry without stale navigation
- a valid CSV and a delayed save

When:

- import is confirmed and the user leaves and reopens import

Then:

- selection remains locked while the accepted operation is pending

When:

- the original save response succeeds

Then:

- the current import visit remains open and becomes usable

<a id="playwright-deck-import-18"></a>

### PLAYWRIGHT-DECK-IMPORT-18 Review import suggests the file name and saves the edited name and format

カテゴリ: `interaction`

区分: 正常系

Given:

- the import page and a valid order.csv

When:

- order.csv is selected

Then:

- the name drops the final .csv and the format starts at Default

When:

- the t and s shortcut letters are typed in the name and pressed in Display format

Then:

- typing stays on the import page

When:

- both letters are pressed outside the fields with Ctrl, Meta and Alt

Then:

- the import page and its input remain

When:

- a code format is chosen and the cards are added

Then:

- the saved Deck uses the entered name and format

<a id="playwright-deck-import-19"></a>

### PLAYWRIGHT-DECK-IMPORT-19 Reject whitespace-only deck names consistently

カテゴリ: `interaction`

区分: 異常系

Given:

- A blank name is rejected with the Deck form message: en
- A blank name is rejected with the Deck form message: ja
- a valid CSV preview whose name is only spaces

When:

- the cards are added

Then:

- the announced Deck form message explains the field and nothing is saved

<a id="playwright-deck-import-20"></a>

### PLAYWRIGHT-DECK-IMPORT-20 A retry after a failed save keeps the entered name and format

カテゴリ: `interaction`

区分: 異常系

Given:

- the first Deck save fails and the preview has an edited name and format

When:

- the cards are added and the save fails

Then:

- the failure is shown and the entered values stay

When:

- the page is left and opened again

Then:

- the submitted name and format are shown again

When:

- the import is retried without changes

Then:

- the retry saves the entered values to the same single Deck

<a id="playwright-deck-import-21"></a>

### PLAYWRIGHT-DECK-IMPORT-21 Suggest the original deck name for each example

カテゴリ: `interaction`

区分: 正常系

Given:

- Full example selection and import: Basic, anonymous
- Full example selection and import: Basic, linked
- Full example selection and import: Math, anonymous
- Full example selection and import: Math, linked
- Full example selection and import: Markdown, anonymous
- Full example selection and import: Markdown, linked
- Full example selection and import: Sample deck, anonymous
- Full example selection and import: Sample deck, linked
- the selected account can preview built-in examples

When:

- the example's source is opened and downloaded

Then:

- download and displayed source preserve each documented field

When:

- the example is previewed

Then:

- all previewed rows retain both sides and keys before saving

When:

- choosing again and reopening the same example

Then:

- re-previewing retains the key without creating a deck

When:

- Add explicitly confirms the example import

Then:

- the imported deck and every card field are available through the real store and route

<a id="playwright-deck-import-22"></a>

### PLAYWRIGHT-DECK-IMPORT-22 The card preview follows the chosen display format

カテゴリ: `interaction`

区分: 正常系

Given:

- a Python back side previewed with the Default format

When:

- python is chosen as the display format

Then:

- the back side is highlighted as Python and nothing is saved

<a id="playwright-deck-import-23"></a>

### PLAYWRIGHT-DECK-IMPORT-23 Ignore terminal newlines and omit zero counts

カテゴリ: `interaction`

区分: 正常系

Given:

- Only real blank rows and nonzero counts are reported: LF after the last record
- Only real blank rows and nonzero counts are reported: CRLF after the last record
- Only real blank rows and nonzero counts are reported: a blank line between records
- the import screen and a valid CSV

When:

- the CSV is selected

Then:

- the counts list only the rows the file really has

<a id="playwright-deck-import-25"></a>

### PLAYWRIGHT-DECK-IMPORT-25 Distinguish the file input border from the background

カテゴリ: `render`

区分: 正常系

Given:

- the file drop zone border stands out dark=false
- the file drop zone border stands out dark=true
- the import screen in the chosen palette before a file is chosen

When:

- the drop zone border is measured

Then:

- it reaches 3:1 against the import background

<a id="playwright-deck-import-24"></a>

### PLAYWRIGHT-DECK-IMPORT-24 Make the selected filename readable and offer one replacement action

カテゴリ: `render`

区分: 正常系

Given:

- The chosen file name stays readable with one way to choose again: en, 320x568
- The chosen file name stays readable with one way to choose again: en, 390x844
- The chosen file name stays readable with one way to choose again: en, 1280x800
- The chosen file name stays readable with one way to choose again: ja, 320x568
- The chosen file name stays readable with one way to choose again: ja, 390x844
- The chosen file name stays readable with one way to choose again: ja, 1280x800
- a previewed CSV at the screen size

When:

- the chosen file is reviewed

Then:

- the name fits one line and choosing again is the only file action

<a id="playwright-deck-import-26"></a>

### PLAYWRIGHT-DECK-IMPORT-26 Confirm import from anywhere in a long preview

カテゴリ: `render`

区分: 正常系

Given:

- A long preview can be confirmed from anywhere: 320x568
- A long preview can be confirmed from anywhere: 375x812
- A long preview can be confirmed from anywhere: 1280x800
- A long preview can be confirmed from anywhere: 812x375
- the import screen at the screen size

When:

- a CSV with 12 valid rows is previewed

Then:

- a tall enough screen already shows the confirmation at its bottom

When:

- the fifth card is scrolled into view

Then:

- the confirmation stays in place without covering the card

<a id="playwright-deck-import-27"></a>

### PLAYWRIGHT-DECK-IMPORT-27 Reject a row that cannot fit in one Card document before saving

カテゴリ: `interaction`

区分: 異常系

Given:

- reviews an answer of 1,100,000 ASCII bytes by its encoded size
- reviews an answer of 400,000 three-byte characters by its encoded size
- reviews an answer of 1,000,000 ASCII bytes by its encoded size
- a linked account on the import screen with no pending writes

When:

- a CSV whose only answer has the given encoded size is selected

Then:

- a row over the Firestore document limit is diagnosed and cannot be confirmed

<a id="playwright-deck-import-28"></a>

### PLAYWRIGHT-DECK-IMPORT-28 Leaving before importing keeps the edited name and format

カテゴリ: `interaction`

区分: 正常系

Given:

- the previewed Basic example has an edited name and format

When:

- another page is opened from the header and import is opened again

Then:

- the preview keeps the edited name and format without saving

When:

- a CSV is chosen instead of the example

Then:

- the form starts from the new file's name and the Default format

<a id="playwright-deck-import-29"></a>

### PLAYWRIGHT-DECK-IMPORT-29 Changing the import step moves the focus to its heading

カテゴリ: `interaction`

区分: 正常系

Given:

- the import page before anything is chosen

When:

- Try this example is activated with Enter

Then:

- the review heading has the focus and Tab continues to the deck name

When:

- Choose file or example is activated with Enter

Then:

- the file step's heading has the focus and Tab continues to the upload

When:

- a CSV is selected

Then:

- the review heading has the focus again

<a id="playwright-deck-import-30"></a>

### PLAYWRIGHT-DECK-IMPORT-30 The browser confirms closing the tab until a pending import finishes

カテゴリ: `interaction`

区分: 正常系

Given:

- an accepted import whose save is pending

When:

- the tab is closed

Then:

- the browser asks first, and declining keeps the import running

When:

- the deck list is opened in the app and the tab is closed there

Then:

- only closing the tab asks again

When:

- the save finishes and the page is reloaded

Then:

- the page reloads without asking

<a id="playwright-deck-import-31"></a>

### PLAYWRIGHT-DECK-IMPORT-31 Show examples in the display language and keep imported ones as added

カテゴリ: `interaction`

区分: 正常系

Given:

- The Japanese example stays Japanese after switching to English: 基本
- The Japanese example stays Japanese after switching to English: 数式
- The Japanese example stays Japanese after switching to English: マークダウン
- the examples on the Japanese import page

When:

- an example is downloaded and previewed

Then:

- the download has the Japanese card and the preview is ready to add

When:

- the example is added and the language changes to English

Then:

- the English screen still has the Japanese card

<a id="playwright-deck-import-35"></a>

### PLAYWRIGHT-DECK-IMPORT-35 A large file's card counts group their digits

カテゴリ: `interaction`

区分: 正常系

Given:

- the import screen

When:

- a CSV with 1,500 cards is selected

Then:

- every count in the preview and on the Add button reads 1,500

<a id="playwright-deck-import-36"></a>

### PLAYWRIGHT-DECK-IMPORT-36 An Arabic card reads from right to left in the preview and in the card list

カテゴリ: `interaction`

区分: 正常系

Given:

- the import screen

When:

- a CSV with an Arabic card is selected

Then:

- both sides read from right to left in the preview

When:

- the card is added

Then:

- its row in the card list reads from right to left

When:

- the card is opened

Then:

- its answer and then its front read from right to left

<a id="playwright-deck-import-37"></a>

### PLAYWRIGHT-DECK-IMPORT-37 Arabic Markdown reads from right to left while formulas and code do not

カテゴリ: `interaction`

区分: 正常系

Given:

- an Arabic card with a formula, a paragraph and a numbered list

When:

- math is chosen as the display format

Then:

- the paragraph starts on the right and the list has its numbers there
- the formula keeps its order from left to right

When:

- python is chosen as the display format

Then:

- the code starts on the left whatever it says
