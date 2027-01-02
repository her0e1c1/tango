# Card List Playwright Integration テスト仕様書

## 目的

Check card ordering, tags, filters, preview navigation and deletion. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-CARD-LIST-01 | interaction | 正常系 | [Name the deck and open card creation directly](#playwright-card-list-01) |
| PLAYWRIGHT-CARD-LIST-54 | render | 正常系 | [Keeps the Deck name whole and Add card reachable at 200% text](#playwright-card-list-54) |
| PLAYWRIGHT-CARD-LIST-02 | render | 正常系 | [Explains no cards and opens creation](#playwright-card-list-02) |
| PLAYWRIGHT-CARD-LIST-03 | render | 正常系 | [Distinguishes and clears zero matches](#playwright-card-list-03) |
| PLAYWRIGHT-CARD-LIST-55 | render | 正常系 | [Counts the shown cards under the Deck name with a saved filter](#playwright-card-list-55) |
| PLAYWRIGHT-CARD-LIST-57 | render | 正常系 | [Keeps sorting, filtering and adding on one row on a phone](#playwright-card-list-57) |
| PLAYWRIGHT-CARD-LIST-58 | render | 正常系 | [Shows up to two lines of a long front](#playwright-card-list-58) |
| PLAYWRIGHT-CARD-LIST-04 | render | 正常系 | [Retains future review cards for browsing](#playwright-card-list-04) |
| PLAYWRIGHT-CARD-LIST-05 | interaction | 正常系 | [View the chosen card](#playwright-card-list-05) |
| PLAYWRIGHT-CARD-LIST-06 | interaction | 正常系 | [Removes selected chips with stable focus](#playwright-card-list-06) |
| PLAYWRIGHT-CARD-LIST-07 | interaction | 正常系 | [Close the enlarged card and restore focus](#playwright-card-list-07) |
| PLAYWRIGHT-CARD-LIST-08 | interaction | 正常系 | [Restore the default sort order](#playwright-card-list-08) |
| PLAYWRIGHT-CARD-LIST-09 | interaction | 正常系 | [Edit the correct card through its menu](#playwright-card-list-09) |
| PLAYWRIGHT-CARD-LIST-10 | render | 正常系 | [Avoid premature empty-state instructions](#playwright-card-list-10) |
| PLAYWRIGHT-CARD-LIST-11 | render | 正常系 | [Preserves full long tag labels on a narrow viewport](#playwright-card-list-11) |
| PLAYWRIGHT-CARD-LIST-12 | interaction | 正常系 | [Move focus to a remaining tag after removal](#playwright-card-list-12) |
| PLAYWRIGHT-CARD-LIST-13 | interaction | 正常系 | [Return focus to Filters when the last tag is removed](#playwright-card-list-13) |
| PLAYWRIGHT-CARD-LIST-14 | interaction | 正常系 | [Preserve selection during Tab navigation](#playwright-card-list-14) |
| PLAYWRIGHT-CARD-LIST-15 | interaction | 正常系 | [Closes a removed menu and never reopens it on reinsertion](#playwright-card-list-15) |
| PLAYWRIGHT-CARD-LIST-16 | interaction | 正常系 | [Preserve the target card when rows move](#playwright-card-list-16) |
| PLAYWRIGHT-CARD-LIST-17 | interaction | 正常系 | [Start creating a card from the empty list](#playwright-card-list-17) |
| PLAYWRIGHT-CARD-LIST-18 | interaction | 正常系 | [Clear filters from an empty result](#playwright-card-list-18) |
| PLAYWRIGHT-CARD-LIST-19 | interaction | 正常系 | [Edit the card belonging to the selected row](#playwright-card-list-19) |
| PLAYWRIGHT-CARD-LIST-20 | render | 正常系 | [Disables operations until deletion finishes](#playwright-card-list-20) |
| PLAYWRIGHT-CARD-LIST-21 | interaction | 正常系 | [Request deletion of the selected card](#playwright-card-list-21) |
| PLAYWRIGHT-CARD-LIST-22 | render | 正常系 | [Keep unavailable row menus closed](#playwright-card-list-22) |
| PLAYWRIGHT-CARD-LIST-23 | interaction | 正常系 | [Preserves opening snapshot, renderer, scroll, focus and entity state](#playwright-card-list-23) |
| PLAYWRIGHT-CARD-LIST-24 | interaction | 正常系 | [Restores Sort when the opener disappears](#playwright-card-list-24) |
| PLAYWRIGHT-CARD-LIST-25 | interaction | 正常系 | [Keeps one notification inside and after the modal](#playwright-card-list-25) |
| PLAYWRIGHT-DECK-FILTER-01 | interaction | 正常系 | [Clear all browsing tags](#playwright-deck-filter-01) |
| PLAYWRIGHT-DECK-FILTER-02 | interaction | 正常系 | [Reveal collapsed tag options](#playwright-deck-filter-02) |
| PLAYWRIGHT-DECK-FILTER-03 | interaction | 正常系 | [Apply tag choices to visible rows](#playwright-deck-filter-03) |
| PLAYWRIGHT-DECK-FILTER-04 | interaction | 正常系 | [Deduplicate tag names](#playwright-deck-filter-04) |
| PLAYWRIGHT-DECK-FILTER-05 | interaction | 正常系 | [Switch between Any and All matching](#playwright-deck-filter-05) |
| PLAYWRIGHT-DECK-FILTER-17 | interaction | 正常系 | [Distinguish the active match mode](#playwright-deck-filter-17) |
| PLAYWRIGHT-DECK-FILTER-06 | interaction | 正常系 | [Allow removal of a tag no longer offered](#playwright-deck-filter-06) |
| PLAYWRIGHT-DECK-FILTER-07 | interaction | 正常系 | [Select expanded tags by keyboard](#playwright-deck-filter-07) |
| PLAYWRIGHT-DECK-FILTER-08 | interaction | 正常系 | [Move focus before a deselected tag collapses](#playwright-deck-filter-08) |
| PLAYWRIGHT-DECK-FILTER-09 | interaction | 正常系 | [Clear the last unavailable tag](#playwright-deck-filter-09) |
| PLAYWRIGHT-DECK-FILTER-10 | interaction | 正常系 | [Move focus before disabling Clear](#playwright-deck-filter-10) |
| PLAYWRIGHT-DECK-FILTER-16 | render | 正常系 | [Gives the enabled Clear button and the Any and All choices the touch size](#playwright-deck-filter-16) |
| PLAYWRIGHT-DECK-FILTER-11 | render | 正常系 | [Omit expansion for eight or fewer choices](#playwright-deck-filter-11) |
| PLAYWRIGHT-DECK-FILTER-12 | render | 正常系 | [Preserve matching mode with no available tags](#playwright-deck-filter-12) |
| PLAYWRIGHT-DECK-FILTER-13 | render | 正常系 | [Scroll through a large selection of tags](#playwright-deck-filter-13) |
| PLAYWRIGHT-DECK-FILTER-14 | render | 正常系 | [Show full long tag names on narrow screens](#playwright-deck-filter-14) |
| PLAYWRIGHT-DECK-FILTER-15 | interaction | 正常系 | [Preserve expansion across language changes](#playwright-deck-filter-15) |
| PLAYWRIGHT-CARD-LIST-26 | interaction | 正常系 | [Sort by most recently added](#playwright-card-list-26) |
| PLAYWRIGHT-CARD-LIST-27 | interaction | 正常系 | [Switch back to the standard order](#playwright-card-list-27) |
| PLAYWRIGHT-CARD-LIST-28 | interaction | 正常系 | [Keep previews and row actions attached to the sorted card](#playwright-card-list-28) |
| PLAYWRIGHT-CARD-LIST-29 | interaction | 正常系 | [Preserve the focused menu when another card changes](#playwright-card-list-29) |
| PLAYWRIGHT-CARD-LIST-30 | interaction | 正常系 | [Filter persistence leaves sorting and the cards available](#playwright-card-list-30) |
| PLAYWRIGHT-CARD-LIST-31 | interaction | 正常系 | [Reset sorting on departure or deck change](#playwright-card-list-31) |
| PLAYWRIGHT-CARD-LIST-32 | interaction | 正常系 | [Filter changes retain the latest choice after pending save failure=false](#playwright-card-list-32) |
| PLAYWRIGHT-CARD-LIST-33 | interaction | 正常系 | [Language and zero-result filters preserve the selected sort order](#playwright-card-list-33) |
| PLAYWRIGHT-CARD-LIST-34 | interaction | 異常系 | [Filter changes retain the latest choice after pending save failure=true](#playwright-card-list-34) |
| PLAYWRIGHT-CARD-LIST-35 | interaction | 正常系 | [Open the answer preview](#playwright-card-list-35) |
| PLAYWRIGHT-CARD-LIST-59 | interaction | 正常系 | [Shows one side at a time from pointer and keyboard](#playwright-card-list-59) |
| PLAYWRIGHT-CARD-LIST-60 | interaction | 正常系 | [Edits the shown Card without returning to its row](#playwright-card-list-60) |
| PLAYWRIGHT-CARD-LIST-61 | render | 正常系 | [Read short cards without scrolling on mobile](#playwright-card-list-61) |
| PLAYWRIGHT-CARD-LIST-62 | interaction | 正常系 | [Moves through the displayed order and starts each Card on its front](#playwright-card-list-62) |
| PLAYWRIGHT-CARD-LIST-66 | interaction | 正常系 | [Switch sides from the bottom of the answer preview](#playwright-card-list-66) |
| PLAYWRIGHT-CARD-LIST-67 | render | 正常系 | [Match the type size of a short answer to its front](#playwright-card-list-67) |
| PLAYWRIGHT-CARD-LIST-63 | render | 正常系 | [Show all card tags in the answer preview](#playwright-card-list-63) |
| PLAYWRIGHT-CARD-LIST-65 | interaction | 正常系 | [Scrolls the text and tags together on a landscape phone](#playwright-card-list-65) |
| PLAYWRIGHT-CARD-LIST-64 | interaction | 正常系 | [Shows the study state of the opened Card](#playwright-card-list-64) |
| PLAYWRIGHT-CARD-LIST-36 | interaction | 正常系 | [Close the answer preview and return to the list](#playwright-card-list-36) |
| PLAYWRIGHT-CARD-LIST-37 | interaction | 正常系 | [Selects answer text by dragging without dismissing](#playwright-card-list-37) |
| PLAYWRIGHT-CARD-LIST-38 | interaction | 正常系 | [Follows reference, footnote and backlink inside the answer](#playwright-card-list-38) |
| PLAYWRIGHT-CARD-LIST-39 | interaction | 正常系 | [Scrolls a long answer vertically using PageDown](#playwright-card-list-39) |
| PLAYWRIGHT-CARD-LIST-40 | interaction | 正常系 | [Scrolls wide code using ArrowRight](#playwright-card-list-40) |
| PLAYWRIGHT-CARD-LIST-41 | interaction | 正常系 | [Scrolls wide math using ArrowRight](#playwright-card-list-41) |
| PLAYWRIGHT-CARD-LIST-42 | render | 正常系 | [Displays the selected deck's card text and tags](#playwright-card-list-42) |
| PLAYWRIGHT-CARD-LIST-43 | interaction | 異常系 | [Recovers from a missing Deck route](#playwright-card-list-43) |
| PLAYWRIGHT-CARD-LIST-44 | interaction | 正常系 | [Cancels deletion and restores the exact trigger without changing data](#playwright-card-list-44) |
| PLAYWRIGHT-CARD-LIST-45 | interaction | 正常系 | [Deleting the last card shows the empty list](#playwright-card-list-45) |
| PLAYWRIGHT-CARD-LIST-46 | interaction | 異常系 | [Deleting the last card recovers from rejection](#playwright-card-list-46) |
| PLAYWRIGHT-CARD-LIST-47 | interaction | 異常系 | [Explain unreadable card counts and recovery](#playwright-card-list-47) |
| PLAYWRIGHT-CARD-LIST-48 | interaction | 正常系 | [Navigates once with t and s while preserving Entity and session data](#playwright-card-list-48) |
| PLAYWRIGHT-CARD-LIST-49 | interaction | 正常系 | [Review and change filters after zero matches](#playwright-card-list-49) |
| PLAYWRIGHT-CARD-LIST-50 | render | 正常系 | [Removes the last tag assignment and individually clears the retained orphan selection](#playwright-card-list-50) |
| PLAYWRIGHT-CARD-LIST-51 | interaction | 正常系 | [Removes the last tag assignment and individually clears the retained orphan selection](#playwright-card-list-51) |
| PLAYWRIGHT-CARD-LIST-53 | render | 正常系 | [Center the deletion confirmation](#playwright-card-list-53) |
| PLAYWRIGHT-CARD-LIST-56 | render | 正常系 | [Keep tag borders and overflow counts visible on mobile](#playwright-card-list-56) |
| PLAYWRIGHT-CARD-LIST-68 | interaction | 正常系 | [Finds cards by front or answer text within the current list](#playwright-card-list-68) |
| PLAYWRIGHT-CARD-LIST-69 | interaction | 正常系 | [Types shortcut letters and composed text in the search](#playwright-card-list-69) |
| PLAYWRIGHT-CARD-LIST-70 | interaction | 正常系 | [Keeps the search through the preview and language and resets it on departure](#playwright-card-list-70) |
| PLAYWRIGHT-CARD-LIST-71 | interaction | 正常系 | [Names footnotes and backlinks in the language of the screen](#playwright-card-list-71) |
| PLAYWRIGHT-CARD-LIST-72 | interaction | 正常系 | [Announces the number of cards when the tag filter changes it](#playwright-card-list-72) |
| PLAYWRIGHT-DECK-FILTER-18 | interaction | 正常系 | [Separate the focus outline from a selected tag](#playwright-deck-filter-18) |
| PLAYWRIGHT-CARD-LIST-114 | interaction | 正常系 | [Moves between cards with the arrow keys while the text is focused](#playwright-card-list-114) |
| PLAYWRIGHT-CARD-LIST-93 | interaction | 正常系 | [Outlines filled buttons and notifications in forced colors](#playwright-card-list-93) |
| PLAYWRIGHT-CARD-LIST-115 | interaction | 正常系 | [Shortens a long front in the names of its controls](#playwright-card-list-115) |
| PLAYWRIGHT-CARD-LIST-113 | interaction | 正常系 | [Leave browser key combinations alone while page shortcuts open Settings and Decks](#playwright-card-list-113) |
| PLAYWRIGHT-CARD-LIST-116 | interaction | 正常系 | [Opens the editor on the side that was shown](#playwright-card-list-116) |
| PLAYWRIGHT-CARD-LIST-103 | interaction | 正常系 | [Shows a link of an unsupported type as text that keeps the answer open](#playwright-card-list-103) |
| PLAYWRIGHT-CARD-LIST-117 | interaction | 正常系 | [Copies the answer of a row as it was typed](#playwright-card-list-117) |
| PLAYWRIGHT-CARD-LIST-118 | interaction | 異常系 | [Reports a failed copy and allows another try](#playwright-card-list-118) |
| PLAYWRIGHT-CARD-LIST-83 | interaction | 正常系 | [Renders a math front as formulas and scrolls a wide one using ArrowRight](#playwright-card-list-83) |
| PLAYWRIGHT-CARD-LIST-119 | interaction | 正常系 | [Keeps focus next to a deleted card](#playwright-card-list-119) |
| PLAYWRIGHT-CARD-LIST-122 | interaction | 異常系 | [Marks a filter that failed to save and saves the same choice again](#playwright-card-list-122) |

<a id="playwright-card-list-01"></a>

### PLAYWRIGHT-CARD-LIST-01 Name the deck and open card creation directly

カテゴリ: `interaction`

区分: 正常系

Given:

- names the Deck and opens creation in one tap
- Deck View of a Deck with five cards is open

When:

- the Card List opens

Then:

- the Deck name heads the page with its count and a direct touch-sized Add card

When:

- Add card is chosen

Then:

- the same Deck's create form opens

Given:

- reports public row and list callback values
- the real Card List presentation has two identified rows

When:

- Add card, a preview and a sort change are requested

Then:

- each callback has its exact public value

When:

- Second's row Edit is selected

Then:

- the selected row id is reported

<a id="playwright-card-list-54"></a>

### PLAYWRIGHT-CARD-LIST-54 Keeps the Deck name whole and Add card reachable at 200% text

カテゴリ: `render`

区分: 正常系

Given:

- the real Card List with cards is open on a 390x844 screen

When:

- the text size is raised to 200%

Then:

- the whole name shows with no word split and Add card stays touch-sized on screen

<a id="playwright-card-list-02"></a>

### PLAYWRIGHT-CARD-LIST-02 Explains no cards and opens creation

カテゴリ: `render`

区分: 正常系

Given:

- the Deck has no cards

When:

- its empty list is rendered

Then:

- no cards and the available creation action are visible

When:

- creation is requested from the empty state

Then:

- creation is for the same Deck

<a id="playwright-card-list-03"></a>

### PLAYWRIGHT-CARD-LIST-03 Distinguishes and clears zero matches

カテゴリ: `render`

区分: 正常系

Given:

- an unavailable selected tag matches no cards

When:

- the filtered list renders

Then:

- filtering has its own empty explanation

When:

- the filter is cleared

Then:

- all five Deck cards return without selected tags

<a id="playwright-card-list-55"></a>

### PLAYWRIGHT-CARD-LIST-55 Counts the shown cards under the Deck name with a saved filter

カテゴリ: `render`

区分: 正常系

Given:

- a saved shared filter matches two of the Deck's three cards and Deck View is open

When:

- the Card List opens

Then:

- the count equals the shown cards and sits under the Deck name

<a id="playwright-card-list-57"></a>

### PLAYWRIGHT-CARD-LIST-57 Keeps sorting, filtering and adding on one row on a phone

カテゴリ: `render`

区分: 正常系

Given:

- the Card List is open on a 375x812 screen

When:

- the application is shown in Japanese

Then:

- the three touch-sized controls share a row without overlapping

<a id="playwright-card-list-58"></a>

### PLAYWRIGHT-CARD-LIST-58 Shows up to two lines of a long front

カテゴリ: `render`

区分: 正常系

Given:

- a Card with a front longer than two lines on a 375x812 screen

When:

- the Card List opens

Then:

- two lines show and the actions stay on screen

<a id="playwright-card-list-04"></a>

### PLAYWRIGHT-CARD-LIST-04 Retains future review cards for browsing

カテゴリ: `render`

区分: 正常系

Given:

- all five cards are due tomorrow and review intervals are enabled

When:

- the real Card List renders

Then:

- all five cards remain available

<a id="playwright-card-list-05"></a>

### PLAYWRIGHT-CARD-LIST-05 View the chosen card

カテゴリ: `interaction`

区分: 正常系

Given:

- opens with keyboard and restores the exact opener
- two different answers are available

When:

- the chosen answer is opened with Enter

Then:

- its answer owns focus and is isolated

When:

- focus is requested on the inert background

Then:

- focus remains on the answer

When:

- page shortcuts are pressed while the preview is open

Then:

- the Card List and preview remain active

When:

- the independent Close action is activated

Then:

- the exact opener regains focus

When:

- another card is opened with Space

Then:

- that named answer opens

Given:

- reports public row and list callback values
- the real Card List presentation has two identified rows

When:

- Add card, a preview and a sort change are requested

Then:

- each callback has its exact public value

When:

- Second's row Edit is selected

Then:

- the selected row id is reported

<a id="playwright-card-list-06"></a>

### PLAYWRIGHT-CARD-LIST-06 Removes selected chips with stable focus

カテゴリ: `interaction`

区分: 正常系

Given:

- A and B both filter the list

When:

- A is removed with Enter

Then:

- B retains focus and four matching rows remain

When:

- the final chip is removed

Then:

- Filters owns focus and five rows return

<a id="playwright-card-list-07"></a>

### PLAYWRIGHT-CARD-LIST-07 Close the enlarged card and restore focus

カテゴリ: `interaction`

区分: 正常系

Given:

- opens with keyboard and restores the exact opener
- two different answers are available

When:

- the chosen answer is opened with Enter

Then:

- its answer owns focus and is isolated

When:

- focus is requested on the inert background

Then:

- focus remains on the answer

When:

- page shortcuts are pressed while the preview is open

Then:

- the Card List and preview remain active

When:

- the independent Close action is activated

Then:

- the exact opener regains focus

When:

- another card is opened with Space

Then:

- that named answer opens

Given:

- reports one public close callback
- the real list presentation has a preview

When:

- its Close card action is selected

Then:

- Close is reported once and its control disappears

<a id="playwright-card-list-08"></a>

### PLAYWRIGHT-CARD-LIST-08 Restore the default sort order

カテゴリ: `interaction`

区分: 正常系

Given:

- sorts and edits the identified row
- five ordered cards are in the list

When:

- newest is selected

Then:

- Fifth is first

When:

- Standard is restored

Then:

- the original order and selection return

When:

- Second's Edit action is chosen

Then:

- that editor has Second's front and no menu

When:

- the editor's Back tab is selected

Then:

- Second's answer is available

Given:

- reports public row and list callback values
- the real Card List presentation has two identified rows

When:

- Add card, a preview and a sort change are requested

Then:

- each callback has its exact public value

When:

- Second's row Edit is selected

Then:

- the selected row id is reported

<a id="playwright-card-list-09"></a>

### PLAYWRIGHT-CARD-LIST-09 Edit the correct card through its menu

カテゴリ: `interaction`

区分: 正常系

Given:

- sorts and edits the identified row
- five ordered cards are in the list

When:

- newest is selected

Then:

- Fifth is first

When:

- Standard is restored

Then:

- the original order and selection return

When:

- Second's Edit action is chosen

Then:

- that editor has Second's front and no menu

When:

- the editor's Back tab is selected

Then:

- Second's answer is available

Given:

- preserves public menu callbacks and item ordering
- the real menu presentation has a Binary search target

When:

- its action menu opens

Then:

- the named group exposes Edit, Copy answer, then Delete

When:

- Edit is selected

Then:

- Edit is reported once and the menu closes

When:

- Delete is selected after reopening

Then:

- Delete is reported once

<a id="playwright-card-list-10"></a>

### PLAYWRIGHT-CARD-LIST-10 Avoid premature empty-state instructions

カテゴリ: `render`

区分: 正常系

Given:

- real AuthProvider hides unconfirmed data
- a real app authentication gate with a ready Card fixture behind it

Then:

- startup is shown without either empty-card message

When:

- authentication is confirmed

Then:

- the stored Card becomes usable

Given:

- renders unknown empty state without inventing a reason
- Card List has no confirmed empty reason

When:

- its public presentation renders

Then:

- structural controls remain without claiming no cards or showing a second shell

<a id="playwright-card-list-11"></a>

### PLAYWRIGHT-CARD-LIST-11 Preserves full long tag labels on a narrow viewport

カテゴリ: `render`

区分: 正常系

Given:

- a long selected tag on a narrow viewport

When:

- Filters opens

Then:

- the candidate and selected chip retain the full name

<a id="playwright-card-list-12"></a>

### PLAYWRIGHT-CARD-LIST-12 Move focus to a remaining tag after removal

カテゴリ: `interaction`

区分: 正常系

Given:

- removes selected chips with stable focus
- A and B both filter the list

When:

- A is removed with Enter

Then:

- B retains focus and four matching rows remain

When:

- the final chip is removed

Then:

- Filters owns focus and five rows return

Given:

- preserves chip callback and complete keyboard order
- the presentation has one and two selected

When:

- Tab and Shift+Tab traverse the chips

Then:

- one regains focus and no removal was requested

When:

- Enter removes one

Then:

- callback identifies one and two receives focus

When:

- Tab leaves the last chip

Then:

- the first Card preview is next

When:

- Space removes the last chip

Then:

- two is reported and the Filters button owns focus

<a id="playwright-card-list-13"></a>

### PLAYWRIGHT-CARD-LIST-13 Return focus to Filters when the last tag is removed

カテゴリ: `interaction`

区分: 正常系

Given:

- removes selected chips with stable focus
- A and B both filter the list

When:

- A is removed with Enter

Then:

- B retains focus and four matching rows remain

When:

- the final chip is removed

Then:

- Filters owns focus and five rows return

Given:

- preserves chip callback and complete keyboard order
- the presentation has one and two selected

When:

- Tab and Shift+Tab traverse the chips

Then:

- one regains focus and no removal was requested

When:

- Enter removes one

Then:

- callback identifies one and two receives focus

When:

- Tab leaves the last chip

Then:

- the first Card preview is next

When:

- Space removes the last chip

Then:

- two is reported and the Filters button owns focus

<a id="playwright-card-list-14"></a>

### PLAYWRIGHT-CARD-LIST-14 Preserve selection during Tab navigation

カテゴリ: `interaction`

区分: 正常系

Given:

- filters real rows, switches Any/All and clears
- three cards have A, B and A+B tags

When:

- A is selected

Then:

- exactly two rows and one selected chip remain

When:

- keyboard focus moves from Any

Then:

- selection and results do not change

When:

- B is also selected

Then:

- Any includes all three rows

When:

- All is selected

Then:

- only Third matches

When:

- Clear is activated with Enter

Then:

- Clear is disabled, Any gets focus and all rows return with no disclosure

Given:

- preserves chip callback and complete keyboard order
- the presentation has one and two selected

When:

- Tab and Shift+Tab traverse the chips

Then:

- one regains focus and no removal was requested

When:

- Enter removes one

Then:

- callback identifies one and two receives focus

When:

- Tab leaves the last chip

Then:

- the first Card preview is next

When:

- Space removes the last chip

Then:

- two is reported and the Filters button owns focus

<a id="playwright-card-list-15"></a>

### PLAYWRIGHT-CARD-LIST-15 Closes a removed menu and never reopens it on reinsertion

カテゴリ: `interaction`

区分: 正常系

Given:

- the list contains Hello and Second

When:

- menus are opened in turn

Then:

- only Second's menu remains

When:

- Second disappears

Then:

- the menu and row disappear

When:

- Second is reinserted

Then:

- its row returns with no open menu

<a id="playwright-card-list-16"></a>

### PLAYWRIGHT-CARD-LIST-16 Preserve the target card when rows move

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps menu identity through incoming order changes
- newest order is selected and Hello's menu is open

When:

- Hello's creation time changes

Then:

- Hello moves to the first row

When:

- Edit is activated from the preserved menu

Then:

- Hello's editor opens

Given:

- preserves View focus and callback through reverse/remove/reinsert
- preserves Edit focus and callback through reverse/remove/reinsert
- a row operation owns focus

When:

- `{label}` updates other rows without moving focus

Then:

- the surviving target still owns focus

When:

- Enter activates the preserved target

Then:

- the callback identifies the same Card

<a id="playwright-card-list-17"></a>

### PLAYWRIGHT-CARD-LIST-17 Start creating a card from the empty list

カテゴリ: `interaction`

区分: 正常系

Given:

- explains no cards and opens creation
- the Deck has no cards

When:

- its empty list is rendered

Then:

- no cards and the available creation action are visible

When:

- creation is requested from the empty state

Then:

- creation is for the same Deck

Given:

- reports one public empty-add request
- the explicit empty presentation has its matching recovery callback

When:

- the empty-state recovery action is selected

Then:

- its callback is called exactly once

<a id="playwright-card-list-18"></a>

### PLAYWRIGHT-CARD-LIST-18 Clear filters from an empty result

カテゴリ: `interaction`

区分: 正常系

Given:

- distinguishes and clears zero matches
- an unavailable selected tag matches no cards

When:

- the filtered list renders

Then:

- filtering has its own empty explanation

When:

- the filter is cleared

Then:

- all five Deck cards return without selected tags

Given:

- reports one public empty-clear request
- the explicit empty presentation has its matching recovery callback

When:

- the empty-state recovery action is selected

Then:

- its callback is called exactly once

<a id="playwright-card-list-19"></a>

### PLAYWRIGHT-CARD-LIST-19 Edit the card belonging to the selected row

カテゴリ: `interaction`

区分: 正常系

Given:

- sorts and edits the identified row
- five ordered cards are in the list

When:

- newest is selected

Then:

- Fifth is first

When:

- Standard is restored

Then:

- the original order and selection return

When:

- Second's Edit action is chosen

Then:

- that editor has Second's front and no menu

When:

- the editor's Back tab is selected

Then:

- Second's answer is available

Given:

- reports public row and list callback values
- the real Card List presentation has two identified rows

When:

- Add card, a preview and a sort change are requested

Then:

- each callback has its exact public value

When:

- Second's row Edit is selected

Then:

- the selected row id is reported

Given:

- displays both tags and edits the identified row
- Third has A and B tags in the real Card List

When:

- that row's Edit is selected

Then:

- the Third Card editor opens

<a id="playwright-card-list-20"></a>

### PLAYWRIGHT-CARD-LIST-20 Disables operations until deletion finishes

カテゴリ: `render`

区分: 正常系

Given:

- both cards are available

When:

- Hello's delete action is requested

Then:

- confirmation identifies Hello while both rows remain

When:

- deletion is submitted and held pending

Then:

- both previews and the menu trigger are disabled without removing rows

When:

- activation is attempted on the disabled trigger

Then:

- no menu opens and both rows remain

When:

- the external deletion succeeds

Then:

- confirmation and Hello disappear while Second is enabled

<a id="playwright-card-list-21"></a>

### PLAYWRIGHT-CARD-LIST-21 Request deletion of the selected card

カテゴリ: `interaction`

区分: 正常系

Given:

- disables operations until deletion finishes
- both cards are available

When:

- Hello's delete action is requested

Then:

- confirmation identifies Hello while both rows remain

When:

- deletion is submitted and held pending

Then:

- both previews and the menu trigger are disabled without removing rows

When:

- activation is attempted on the disabled trigger

Then:

- no menu opens and both rows remain

When:

- the external deletion succeeds

Then:

- confirmation and Hello disappear while Second is enabled

Given:

- preserves public menu callbacks and item ordering
- the real menu presentation has a Binary search target

When:

- its action menu opens

Then:

- the named group exposes Edit, Copy answer, then Delete

When:

- Edit is selected

Then:

- Edit is reported once and the menu closes

When:

- Delete is selected after reopening

Then:

- Delete is reported once

<a id="playwright-card-list-22"></a>

### PLAYWRIGHT-CARD-LIST-22 Keep unavailable row menus closed

カテゴリ: `render`

区分: 正常系

Given:

- disables operations until deletion finishes
- both cards are available

When:

- Hello's delete action is requested

Then:

- confirmation identifies Hello while both rows remain

When:

- deletion is submitted and held pending

Then:

- both previews and the menu trigger are disabled without removing rows

When:

- activation is attempted on the disabled trigger

Then:

- no menu opens and both rows remain

When:

- the external deletion succeeds

Then:

- confirmation and Hello disappear while Second is enabled

Given:

- hides a disabled menu even when open is requested
- disabled and open are both supplied to the real menu

When:

- its presentation renders

Then:

- the trigger is disabled and there is no menu

<a id="playwright-card-list-23"></a>

### PLAYWRIGHT-CARD-LIST-23 Preserves opening snapshot, renderer, scroll, focus and entity state

カテゴリ: `interaction`

区分: 正常系

Given:

- a long answer and a running session exist

When:

- the answer is opened and scrolled

Then:

- reading is at 200 without changing entity data

When:

- incoming store data changes that card's content and renderer tag

Then:

- the row updates while the open answer and focus remain

When:

- the card is closed and reopened

Then:

- reopening uses updated code without changing entity data

<a id="playwright-card-list-24"></a>

### PLAYWRIGHT-CARD-LIST-24 Restores Sort when the opener disappears

カテゴリ: `interaction`

区分: 正常系

Given:

- a connected card opens its answer

When:

- incoming data removes every card while Next has focus

Then:

- its answer remains readable without the original row

When:

- the retained answer is closed

Then:

- Sort receives focus in the empty list

<a id="playwright-card-list-25"></a>

### PLAYWRIGHT-CARD-LIST-25 Keeps one notification inside and after the modal

カテゴリ: `interaction`

区分: 正常系

Given:

- the Page owns an open answer and one Toast viewport

When:

- a persistent warning arrives

Then:

- one live region is inside the modal and focus stays on its answer

When:

- the user closes the answer

Then:

- the same visible warning returns to the Page with its dismissal action

<a id="playwright-deck-filter-01"></a>

### PLAYWRIGHT-DECK-FILTER-01 Clear all browsing tags

カテゴリ: `interaction`

区分: 正常系

Given:

- filters real rows, switches Any/All and clears
- three cards have A, B and A+B tags

When:

- A is selected

Then:

- exactly two rows and one selected chip remain

When:

- keyboard focus moves from Any

Then:

- selection and results do not change

When:

- B is also selected

Then:

- Any includes all three rows

When:

- All is selected

Then:

- only Third matches

When:

- Clear is activated with Enter

Then:

- Clear is disabled, Any gets focus and all rows return with no disclosure

Given:

- reports the cleared form value
- DeckFilterForm has tag 1 selected

When:

- Clear is selected

Then:

- an empty selection is reported and tag 1 is unchecked

<a id="playwright-deck-filter-02"></a>

### PLAYWRIGHT-DECK-FILTER-02 Reveal collapsed tag options

カテゴリ: `interaction`

区分: 正常系

Given:

- reveals extra tags with keyboard and preserves state on translation
- twelve candidate tags are collapsed

When:

- the disclosure is activated with Enter

Then:

- the first additional tag receives focus

When:

- Space selects that tag

Then:

- only Tagged 9 remains

When:

- application language changes

Then:

- all tags remain expanded and the selection survives

Given:

- traverses every disclosed tag and restores disclosure focus
- twelve component options are collapsed

When:

- Enter reveals them

Then:

- all twelve options are visible and expanded
- `{tag}` is the next keyboard target

When:

- Tab continues

Then:

- Show fewer receives focus

When:

- Space collapses them

Then:

- eight remain and disclosure retains focus

<a id="playwright-deck-filter-03"></a>

### PLAYWRIGHT-DECK-FILTER-03 Apply tag choices to visible rows

カテゴリ: `interaction`

区分: 正常系

Given:

- filters real rows, switches Any/All and clears
- three cards have A, B and A+B tags

When:

- A is selected

Then:

- exactly two rows and one selected chip remain

When:

- keyboard focus moves from Any

Then:

- selection and results do not change

When:

- B is also selected

Then:

- Any includes all three rows

When:

- All is selected

Then:

- only Third matches

When:

- Clear is activated with Enter

Then:

- Clear is disabled, Any gets focus and all rows return with no disclosure

Given:

- preserves component callbacks for selecting, Any/All and clearing
- two options and Any are selected in the real DeckFilterForm

When:

- one is selected

Then:

- the public callback receives one without a combobox

When:

- `{name}` is selected

Then:

- the matching value is reported and selected

When:

- Clear is selected

Then:

- it is disabled and Any owns focus

<a id="playwright-deck-filter-04"></a>

### PLAYWRIGHT-DECK-FILTER-04 Deduplicate tag names

カテゴリ: `interaction`

区分: 正常系

Given:

- filters real rows, switches Any/All and clears
- three cards have A, B and A+B tags

When:

- A is selected

Then:

- exactly two rows and one selected chip remain

When:

- keyboard focus moves from Any

Then:

- selection and results do not change

When:

- B is also selected

Then:

- Any includes all three rows

When:

- All is selected

Then:

- only Third matches

When:

- Clear is activated with Enter

Then:

- Clear is disabled, Any gets focus and all rows return with no disclosure

Given:

- deduplicates existing selections when toggling two
- deduplicates existing selections when toggling one
- selected values contain one twice

When:

- `{option}` is toggled

Then:

- the callback contains each selected value once

<a id="playwright-deck-filter-05"></a>

### PLAYWRIGHT-DECK-FILTER-05 Switch between Any and All matching

カテゴリ: `interaction`

区分: 正常系

Given:

- filters real rows, switches Any/All and clears
- three cards have A, B and A+B tags

When:

- A is selected

Then:

- exactly two rows and one selected chip remain

When:

- keyboard focus moves from Any

Then:

- selection and results do not change

When:

- B is also selected

Then:

- Any includes all three rows

When:

- All is selected

Then:

- only Third matches

When:

- Clear is activated with Enter

Then:

- Clear is disabled, Any gets focus and all rows return with no disclosure

Given:

- preserves component callbacks for selecting, Any/All and clearing
- two options and Any are selected in the real DeckFilterForm

When:

- one is selected

Then:

- the public callback receives one without a combobox

When:

- `{name}` is selected

Then:

- the matching value is reported and selected

When:

- Clear is selected

Then:

- it is disabled and Any owns focus

<a id="playwright-deck-filter-17"></a>

### PLAYWRIGHT-DECK-FILTER-17 Distinguish the active match mode

カテゴリ: `interaction`

区分: 正常系

Given:

- the selected Any or All match stands out dark=false
- the selected Any or All match stands out dark=true
- open tag filters in the chosen palette with Any selected

When:

- the Any and All segments are measured

Then:

- only the selected Any edge stands out from the unselected segment's background

When:

- All is selected and both segments are measured

Then:

- only the selected All edge stands out from the unselected segment's background

<a id="playwright-deck-filter-06"></a>

### PLAYWRIGHT-DECK-FILTER-06 Allow removal of a tag no longer offered

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps and removes unavailable selected tags
- missing and A are selected

When:

- A and then missing are removed individually

Then:

- missing disappears, A gets focus and all five rows return

Given:

- keeps unavailable selected choices first and deduplicates the exact candidate order
- duplicate options and duplicate stale selections

When:

- collapsed choices render

Then:

- selected values precede eight unselected values without duplicates

When:

- twelve is revealed, selected and the list collapsed

Then:

- stale, four and twelve stay first and only two choices remain hidden

<a id="playwright-deck-filter-07"></a>

### PLAYWRIGHT-DECK-FILTER-07 Select expanded tags by keyboard

カテゴリ: `interaction`

区分: 正常系

Given:

- reveals extra tags with keyboard and preserves state on translation
- twelve candidate tags are collapsed

When:

- the disclosure is activated with Enter

Then:

- the first additional tag receives focus

When:

- Space selects that tag

Then:

- only Tagged 9 remains

When:

- application language changes

Then:

- all tags remain expanded and the selection survives

Given:

- traverses every disclosed tag and restores disclosure focus
- twelve component options are collapsed

When:

- Enter reveals them

Then:

- all twelve options are visible and expanded
- `{tag}` is the next keyboard target

When:

- Tab continues

Then:

- Show fewer receives focus

When:

- Space collapses them

Then:

- eight remain and disclosure retains focus

<a id="playwright-deck-filter-08"></a>

### PLAYWRIGHT-DECK-FILTER-08 Move focus before a deselected tag collapses

カテゴリ: `interaction`

区分: 正常系

Given:

- moves focus before a deselected choice collapses
- the twelfth tag is selected outside the collapsed eight

When:

- Space deselects it

Then:

- it disappears, the first choice gets focus and all rows return

Given:

- restores focus when hidden option disappears
- the selected component choice will disappear when deselected

When:

- Space removes it

Then:

- an available control owns focus

<a id="playwright-deck-filter-09"></a>

### PLAYWRIGHT-DECK-FILTER-09 Clear the last unavailable tag

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps and removes unavailable selected tags
- missing and A are selected

When:

- A and then missing are removed individually

Then:

- missing disappears, A gets focus and all five rows return

Given:

- restores focus when stale option disappears
- the selected component choice will disappear when deselected

When:

- Space removes it

Then:

- an available control owns focus

<a id="playwright-deck-filter-10"></a>

### PLAYWRIGHT-DECK-FILTER-10 Move focus before disabling Clear

カテゴリ: `interaction`

区分: 正常系

Given:

- filters real rows, switches Any/All and clears
- three cards have A, B and A+B tags

When:

- A is selected

Then:

- exactly two rows and one selected chip remain

When:

- keyboard focus moves from Any

Then:

- selection and results do not change

When:

- B is also selected

Then:

- Any includes all three rows

When:

- All is selected

Then:

- only Third matches

When:

- Clear is activated with Enter

Then:

- Clear is disabled, Any gets focus and all rows return with no disclosure

Given:

- preserves component callbacks for selecting, Any/All and clearing
- two options and Any are selected in the real DeckFilterForm

When:

- one is selected

Then:

- the public callback receives one without a combobox

When:

- `{name}` is selected

Then:

- the matching value is reported and selected

When:

- Clear is selected

Then:

- it is disabled and Any owns focus

<a id="playwright-deck-filter-16"></a>

### PLAYWRIGHT-DECK-FILTER-16 Gives the enabled Clear button and the Any and All choices the touch size

カテゴリ: `render`

区分: 正常系

Given:

- the Card List with tagged cards on a 390x844 touch screen

When:

- the filters open and A is selected

Then:

- Clear, Any and All are at least 44px in both directions

<a id="playwright-deck-filter-11"></a>

### PLAYWRIGHT-DECK-FILTER-11 Omit expansion for eight or fewer choices

カテゴリ: `render`

区分: 正常系

Given:

- filters real rows, switches Any/All and clears
- three cards have A, B and A+B tags

When:

- A is selected

Then:

- exactly two rows and one selected chip remain

When:

- keyboard focus moves from Any

Then:

- selection and results do not change

When:

- B is also selected

Then:

- Any includes all three rows

When:

- All is selected

Then:

- only Third matches

When:

- Clear is activated with Enter

Then:

- Clear is disabled, Any gets focus and all rows return with no disclosure

Given:

- shows exactly eight component choices without disclosure
- eight unselected candidate tags

When:

- the choices render

Then:

- all eight, No filter and disabled Clear are present

<a id="playwright-deck-filter-12"></a>

### PLAYWRIGHT-DECK-FILTER-12 Preserve matching mode with no available tags

カテゴリ: `render`

区分: 正常系

Given:

- retains All without candidate tags
- all cards are untagged and All is selected

When:

- Filters is opened

Then:

- no-tags copy appears and All and all five rows remain

Given:

- renders empty All without choices or disclosure
- no component candidates and All

When:

- choices render

Then:

- All survives with no checkbox or disclosure

<a id="playwright-deck-filter-13"></a>

### PLAYWRIGHT-DECK-FILTER-13 Scroll through a large selection of tags

カテゴリ: `render`

区分: 正常系

Given:

- keeps eighty selected tags in bounded scrolling regions
- eighty tags are selected on a narrow viewport

When:

- the selected tags are scrolled to the end

Then:

- the final selected chip is available

When:

- candidate choices open

Then:

- all eighty selected choices are in a bounded scrolling region

Given:

- keeps all 120 selected component options in an auto scrolling region
- 120 selected choices

When:

- the real DeckFilterForm renders

Then:

- all selected values and count remain without disclosure in an auto-scroll region

<a id="playwright-deck-filter-14"></a>

### PLAYWRIGHT-DECK-FILTER-14 Show full long tag names on narrow screens

カテゴリ: `render`

区分: 正常系

Given:

- preserves full long tag labels on a narrow viewport
- a long selected tag on a narrow viewport

When:

- Filters opens

Then:

- the candidate and selected chip retain the full name

Given:

- preserves a full long component choice
- one unbroken long tag

When:

- its choice renders

Then:

- the accessible name contains the entire tag

<a id="playwright-deck-filter-15"></a>

### PLAYWRIGHT-DECK-FILTER-15 Preserve expansion across language changes

カテゴリ: `interaction`

区分: 正常系

Given:

- reveals extra tags with keyboard and preserves state on translation
- twelve candidate tags are collapsed

When:

- the disclosure is activated with Enter

Then:

- the first additional tag receives focus

When:

- Space selects that tag

Then:

- only Tagged 9 remains

When:

- application language changes

Then:

- all tags remain expanded and the selection survives

Given:

- retains all ten revealed component choices on language change
- ten choices are expanded

When:

- language changes to Japanese

Then:

- expansion and every option remain

<a id="playwright-card-list-26"></a>

### PLAYWRIGHT-CARD-LIST-26 Sort by most recently added

カテゴリ: `interaction`

区分: 正常系

Given:

- stable sorting without a filter
- stable sorting with a filter
- distinct creation times, stable ties and a running session

When:

- newest order is chosen using the keyboard

Then:

- creation time sorts with stable ties and the same count

When:

- the oldest Card is previewed and closed

Then:

- sorting and all Entity, preferences and session data remain unchanged

When:

- Standard is restored by keyboard

Then:

- the standard relative order and data return

<a id="playwright-card-list-27"></a>

### PLAYWRIGHT-CARD-LIST-27 Switch back to the standard order

カテゴリ: `interaction`

区分: 正常系

Given:

- stable sorting without a filter
- stable sorting with a filter
- distinct creation times, stable ties and a running session

When:

- newest order is chosen using the keyboard

Then:

- creation time sorts with stable ties and the same count

When:

- the oldest Card is previewed and closed

Then:

- sorting and all Entity, preferences and session data remain unchanged

When:

- Standard is restored by keyboard

Then:

- the standard relative order and data return

<a id="playwright-card-list-28"></a>

### PLAYWRIGHT-CARD-LIST-28 Keep previews and row actions attached to the sorted card

カテゴリ: `interaction`

区分: 正常系

Given:

- stable sorting without a filter
- stable sorting with a filter
- distinct creation times, stable ties and a running session

When:

- newest order is chosen using the keyboard

Then:

- creation time sorts with stable ties and the same count

When:

- the oldest Card is previewed and closed

Then:

- sorting and all Entity, preferences and session data remain unchanged

When:

- Standard is restored by keyboard

Then:

- the standard relative order and data return

<a id="playwright-card-list-29"></a>

### PLAYWRIGHT-CARD-LIST-29 Preserve the focused menu when another card changes

カテゴリ: `interaction`

区分: 正常系

Given:

- row menus remain stable after add
- row menus remain stable after update-second
- row menus remain stable after remove-second
- row menus remain stable after remove-first
- the newest-first list has the first card's menu open

When:

- another card changes or the menu's own card is removed

Then:

- only removal of the menu target closes its menu

Given:

- keyboard focus stays on View after add
- keyboard focus stays on Edit after add
- keyboard focus stays on View after update-second
- keyboard focus stays on Edit after update-second
- keyboard focus stays on View after remove-second
- keyboard focus stays on Edit after remove-second
- the newest-first list has keyboard focus on View or on Edit in the menu of Hello

When:

- another card is added, updated or removed

Then:

- the change is shown, focus has not moved and nothing is saved

When:

- Enter is pressed without moving focus

Then:

- the answer or the editor of Hello opens

<a id="playwright-card-list-30"></a>

### PLAYWRIGHT-CARD-LIST-30 Filter persistence leaves sorting and the cards available

カテゴリ: `interaction`

区分: 正常系

Given:

- a filter save is waiting on external persistence

When:

- a different sort order is selected during the pending save

Then:

- sorting is accepted and retains its value

When:

- a matching card is opened during the same save

Then:

- its answer is shown

When:

- the answer is closed and that card is deleted during the same save

Then:

- only that card leaves the filtered list, and a card can be added

When:

- the filter save finishes

Then:

- the same cards stay under the chosen tag

<a id="playwright-card-list-31"></a>

### PLAYWRIGHT-CARD-LIST-31 Reset sorting on departure or deck change

カテゴリ: `interaction`

区分: 正常系

Given:

- resets sorting after leaving and returning through browser history
- newest order is selected

When:

- tango navigates home and browser Back returns

Then:

- sorting resets to Standard without changing data

Given:

- restores Standard on reload and Deck View ignores transient list sorting all
- restores Standard on reload and Deck View ignores transient list sorting filtered
- newest order in the filtered or unfiltered real list

When:

- the real application route reloads

Then:

- Standard order returns with the prepared data

When:

- newest is selected and Deck View is opened

Then:

- View starts with the standard oldest Card without data changes

<a id="playwright-card-list-32"></a>

### PLAYWRIGHT-CARD-LIST-32 Filter changes retain the latest choice after pending save failure=false

カテゴリ: `interaction`

区分: 正常系

Given:

- a card filter save can be delayed and fails only when specified

When:

- the user selects A then B while the first save is pending

Then:

- the current choice stays available after the response

When:

- another choice is saved and the list is revisited

Then:

- the last full filter is restored

<a id="playwright-card-list-33"></a>

### PLAYWRIGHT-CARD-LIST-33 Language and zero-result filters preserve the selected sort order

カテゴリ: `interaction`

区分: 正常系

Given:

- newest-first sorting and tagged cards

When:

- language changes and an All filter is selected

Then:

- the sorting choice survives translation

When:

- language returns and a filter with no matches is selected

Then:

- sort order remains newest after filtering

<a id="playwright-card-list-34"></a>

### PLAYWRIGHT-CARD-LIST-34 Filter changes retain the latest choice after pending save failure=true

カテゴリ: `interaction`

区分: 異常系

Given:

- a card filter save can be delayed and fails only when specified

When:

- the user selects A then B while the first save is pending

Then:

- the current choice stays available after the response

When:

- another choice is saved and the list is revisited

Then:

- the last full filter is restored

<a id="playwright-card-list-35"></a>

### PLAYWRIGHT-CARD-LIST-35 Open the answer preview

カテゴリ: `interaction`

区分: 正常系

Given:

- opens a named answer and traps keyboard focus: Enter
- opens a named answer and traps keyboard focus: Space
- opens a named answer and traps keyboard focus: pointer
- the opener is reachable in normal Tab order

When:

- the selected input opens the answer

Then:

- the named preview owns focus

When:

- focus is requested on the inert background

Then:

- the answer still owns focus

When:

- `{key}` traverses the modal

Then:

- focus stays on the next modal control

When:

- page shortcuts are pressed inside the modal

Then:

- the same Card List and preview remain

<a id="playwright-card-list-59"></a>

### PLAYWRIGHT-CARD-LIST-59 Shows one side at a time from pointer and keyboard

カテゴリ: `interaction`

区分: 正常系

Given:

- a Card is open on its back

When:

- Front is selected with the pointer

Then:

- only the front is shown

When:

- `{key}` is pressed on the selected tab

Then:

- focus and the shown side move together

When:

- the Card is closed and reopened

Then:

- it starts on its back again

<a id="playwright-card-list-60"></a>

### PLAYWRIGHT-CARD-LIST-60 Edits the shown Card without returning to its row

カテゴリ: `interaction`

区分: 正常系

Given:

- Second is open

When:

- Edit is selected

Then:

- Second opens in the editor without the preview

<a id="playwright-card-list-61"></a>

### PLAYWRIGHT-CARD-LIST-61 Read short cards without scrolling on mobile

カテゴリ: `render`

区分: 正常系

Given:

- fits a short Card without scrolling at 320x568
- fits a short Card without scrolling at 375x812
- a phone-sized Card List

When:

- a Card with a short back is opened

Then:

- the header stays on one line

When:

- `{side}` is selected

Then:

- there is nothing to scroll

<a id="playwright-card-list-62"></a>

### PLAYWRIGHT-CARD-LIST-62 Moves through the displayed order and starts each Card on its front

カテゴリ: `interaction`

区分: 正常系

Given:

- the first Card of the newest order is open on its back

When:

- Next is pressed

Then:

- the following Card shows its front and Next keeps focus

When:

- Next reaches the last Card

Then:

- Next is unavailable without losing focus

When:

- the unavailable Next and then Previous are pressed

Then:

- only Previous moves

When:

- the preview is closed

Then:

- focus is on the visible row of the Card shown last

<a id="playwright-card-list-66"></a>

### PLAYWRIGHT-CARD-LIST-66 Switch sides from the bottom of the answer preview

カテゴリ: `interaction`

区分: 正常系

Given:

- switches sides from the bottom bar at 320x568
- switches sides from the bottom bar at 375x812
- the reader has moved on to Second

When:

- Show back is pressed

Then:

- only the back is shown and the control keeps focus

When:

- Show front is pressed

Then:

- only the front is shown again
- the control is large enough and on one line with the arrows

<a id="playwright-card-list-67"></a>

### PLAYWRIGHT-CARD-LIST-67 Match the type size of a short answer to its front

カテゴリ: `render`

区分: 正常系

Given:

- enlarges only a short back at 320x568
- enlarges only a short back at 375x812
- a short back, a back over 60 characters and a back over four lines are listed

When:

- the Card with the short back is opened

Then:

- its back needs no scrolling

When:

- the reader moves on to `{name}`

Then:

- its front has the size of the short back

When:

- its back is shown

Then:

- the long back keeps the body size

<a id="playwright-card-list-63"></a>

### PLAYWRIGHT-CARD-LIST-63 Show all card tags in the answer preview

カテゴリ: `render`

区分: 正常系

Given:

- shows every tag on both sides at 320x568
- shows every tag on both sides at 375x812
- a Card whose row cannot show all five tags

When:

- the Card is opened
- `{side}` is selected

Then:

- every tag is inside the tag area without scrolling

<a id="playwright-card-list-65"></a>

### PLAYWRIGHT-CARD-LIST-65 Scrolls the text and tags together on a landscape phone

カテゴリ: `interaction`

区分: 正常系

Given:

- a Card with a long back is open at 812x375

When:

- the reader scrolls to its tag

Then:

- the tag is readable while the header stays in place

When:

- Front and then Back are selected

Then:

- the back starts at the top

<a id="playwright-card-list-64"></a>

### PLAYWRIGHT-CARD-LIST-64 Shows the study state of the opened Card

カテゴリ: `interaction`

区分: 正常系

Given:

- an unrated Card and a Card rated just now are listed

When:

- the unrated Card is opened

Then:

- it reports no study without an invented estimate

When:

- the rated Card is shown

Then:

- its estimated recall and next review are shown

When:

- the Card is reopened after its review time

Then:

- the review is due and the estimate has dropped

<a id="playwright-card-list-36"></a>

### PLAYWRIGHT-CARD-LIST-36 Close the answer preview and return to the list

カテゴリ: `interaction`

区分: 正常系

Given:

- closes with Escape without changing data or list conditions
- closes with Close card without changing data or list conditions
- an answer is open with its original entity data and list order

When:

- the selected close input is used

Then:

- focus and the unchanged list return

<a id="playwright-card-list-37"></a>

### PLAYWRIGHT-CARD-LIST-37 Selects answer text by dragging without dismissing

カテゴリ: `interaction`

区分: 正常系

Given:

- an answer contains selectable text

When:

- the pointer drags across the rendered text

Then:

- answer text is selected within the still-open preview

<a id="playwright-card-list-38"></a>

### PLAYWRIGHT-CARD-LIST-38 Follows reference, footnote and backlink inside the answer

カテゴリ: `interaction`

区分: 正常系

Given:

- a rich answer contains an in-page reference and footnote

When:

- the reference and backlink are followed

Then:

- the marker is readable in the same preview

<a id="playwright-card-list-39"></a>

### PLAYWRIGHT-CARD-LIST-39 Scrolls a long answer vertically using PageDown

カテゴリ: `interaction`

区分: 正常系

Given:

- a long answer is open

When:

- the focused reader receives PageDown

Then:

- that reader scrolls and the preview stays open

<a id="playwright-card-list-40"></a>

### PLAYWRIGHT-CARD-LIST-40 Scrolls wide code using ArrowRight

カテゴリ: `interaction`

区分: 正常系

Given:

- a wide answer renderer is open

When:

- the renderer is focused and ArrowRight is pressed

Then:

- its own horizontal position changes without closing the answer

<a id="playwright-card-list-41"></a>

### PLAYWRIGHT-CARD-LIST-41 Scrolls wide math using ArrowRight

カテゴリ: `interaction`

区分: 正常系

Given:

- a wide answer renderer is open

When:

- the renderer is focused and ArrowRight is pressed

Then:

- its own horizontal position changes without closing the answer

<a id="playwright-card-list-42"></a>

### PLAYWRIGHT-CARD-LIST-42 Displays the selected deck's card text and tags

カテゴリ: `render`

区分: 正常系

Given:

- tagged cards belong to the current and another deck

When:

- the selected deck list is read

Then:

- front text and tags belong to the selected deck

<a id="playwright-card-list-43"></a>

### PLAYWRIGHT-CARD-LIST-43 Recovers from a missing Deck route

カテゴリ: `interaction`

区分: 異常系

Given:

- the requested Deck is absent

When:

- its missing route renders
- Go home is chosen

Then:

- the Deck list is reached

<a id="playwright-card-list-44"></a>

### PLAYWRIGHT-CARD-LIST-44 Cancels deletion and restores the exact trigger without changing data

カテゴリ: `interaction`

区分: 正常系

Given:

- Hello's irreversible deletion is being confirmed

When:

- Cancel is selected

Then:

- focus returns and the original Card remains unchanged

<a id="playwright-card-list-45"></a>

### PLAYWRIGHT-CARD-LIST-45 Deleting the last card shows the empty list

カテゴリ: `interaction`

区分: 正常系

Given:

- one card in the current deck and an unrelated card in another deck

When:

- deletion is confirmed

Then:

- success closes confirmation and the card list becomes empty

<a id="playwright-card-list-46"></a>

### PLAYWRIGHT-CARD-LIST-46 Deleting the last card recovers from rejection

カテゴリ: `interaction`

区分: 異常系

Given:

- one card in the current deck and an unrelated card in another deck

When:

- deletion is confirmed

Then:

- rejected deletion leaves the same card available

When:

- deletion is reopened and retried

Then:

- success closes confirmation and the card list becomes empty

<a id="playwright-card-list-47"></a>

### PLAYWRIGHT-CARD-LIST-47 Explain unreadable card counts and recovery

カテゴリ: `interaction`

区分: 異常系

Given:

- unreadable cards recover progressively from 1 excluded records
- unreadable cards recover progressively from 2 excluded records
- two saved cards with the specified unreadable subset

When:

- the list renders the usable subset

Then:

- unreadable data is warned about without changing saved values

When:

- another excluded record becomes readable

Then:

- its original card returns and the warning count falls

<a id="playwright-card-list-48"></a>

### PLAYWRIGHT-CARD-LIST-48 Navigates once with t and s while preserving Entity and session data

カテゴリ: `interaction`

区分: 正常系

Given:

- the list has cards and a running session without an input or dialog

When:

- t is pressed

Then:

- the Deck list opens

When:

- Back returns to the list and s is pressed

Then:

- Settings opens without changing the prepared data

<a id="playwright-card-list-49"></a>

### PLAYWRIGHT-CARD-LIST-49 Review and change filters after zero matches

カテゴリ: `interaction`

区分: 正常系

Given:

- clears no-match conditions and restores both browsing pages
- two unavailable tags with All match no cards

When:

- the filters are opened and Clear is selected

Then:

- Any with no tags displays every Card

When:

- the cleared Deck View opens

Then:

- all four cards are viewable without unrelated data changes

Given:

- preserves two active All filters that match no cards in both browsing pages
- target and other are both selected with All

When:

- the list and its filters are opened

Then:

- both filters remain selected with a usable clear action

When:

- the same Deck opens in View mode

Then:

- matching zero stays distinct from no cards without changing data

<a id="playwright-card-list-50"></a>

### PLAYWRIGHT-CARD-LIST-50 Removes the last tag assignment and individually clears the retained orphan selection

カテゴリ: `render`

区分: 正常系

Given:

- one of two cards has kept and only another Deck has other-only

When:

- kept is selected and Deck View opened

Then:

- exactly one matching card is viewable

When:

- the last assignment is removed through the real Card editor and saved

Then:

- no matching rows remain but the orphan checkbox remains checked

When:

- filters are reopened

Then:

- the orphan checkbox remains checked

When:

- only that checkbox is toggled off

Then:

- the unused candidate disappears and both cards return

When:

- the unfiltered Deck View opens

Then:

- the same two cards begin at one of two

<a id="playwright-card-list-51"></a>

### PLAYWRIGHT-CARD-LIST-51 Removes the last tag assignment and individually clears the retained orphan selection

カテゴリ: `interaction`

区分: 正常系

Given:

- one of two cards has kept and only another Deck has other-only

When:

- kept is selected and Deck View opened

Then:

- exactly one matching card is viewable

When:

- the last assignment is removed through the real Card editor and saved

Then:

- no matching rows remain but the orphan checkbox remains checked

When:

- filters are reopened

Then:

- the orphan checkbox remains checked

When:

- only that checkbox is toggled off

Then:

- the unused candidate disappears and both cards return

When:

- the unfiltered Deck View opens

Then:

- the same two cards begin at one of two

<a id="playwright-card-list-53"></a>

### PLAYWRIGHT-CARD-LIST-53 Center the deletion confirmation

カテゴリ: `render`

区分: 正常系

Given:

- centers the delete confirmation at 390x844
- centers the delete confirmation at 1280x800
- the Card List at the chosen viewport

When:

- Hello's delete action is requested

Then:

- the confirmation has equal gaps on opposite sides of the viewport

<a id="playwright-card-list-56"></a>

### PLAYWRIGHT-CARD-LIST-56 Keep tag borders and overflow counts visible on mobile

カテゴリ: `render`

区分: 正常系

Given:

- keeps long tag badges and the remaining count within a row at 320px
- keeps long tag badges and the remaining count within a row at 375px
- a Card with five tags, including a long name, on a narrow screen

When:

- the Card's tag summary is displayed

Then:

- complete badges and a remaining count fit without clipping, with every name accessible

<a id="playwright-card-list-68"></a>

### PLAYWRIGHT-CARD-LIST-68 Finds cards by front or answer text within the current list

カテゴリ: `interaction`

区分: 正常系

Given:

- a tag filter shows two of three cards, newest first

When:

- a word found only in the answers is searched in capitals

Then:

- both filtered cards remain, newest first

When:

- part of one front is searched with surrounding spaces

Then:

- only that card is shown and counted

When:

- a card outside the tag filter is searched

Then:

- no match is explained while the search and the tag remain

When:

- the search is cleared

Then:

- the filtered newest list returns without changing data and the search keeps focus

<a id="playwright-card-list-69"></a>

### PLAYWRIGHT-CARD-LIST-69 Types shortcut letters and composed text in the search

カテゴリ: `interaction`

区分: 正常系

Given:

- the search of a Deck with five cards has focus

When:

- t and s are typed

Then:

- the letters stay in the search and the list remains open

When:

- the letters are replaced with text committed from an input method

Then:

- the committed text appears once and finds the card with that answer

When:

- Enter is pressed

Then:

- the search loses focus, which closes a phone's keyboard, and its result stays

<a id="playwright-card-list-70"></a>

### PLAYWRIGHT-CARD-LIST-70 Keeps the search through the preview and language and resets it on departure

カテゴリ: `interaction`

区分: 正常系

Given:

- a search leaves two of three cards

When:

- the first result opens and the next card is chosen

Then:

- the preview moves only through the results

When:

- the preview closes and the language changes

Then:

- the same search and results remain

When:

- the Deck list opens and browser Back returns

Then:

- the search is empty and every card is shown

<a id="playwright-card-list-71"></a>

### PLAYWRIGHT-CARD-LIST-71 Names footnotes and backlinks in the language of the screen

カテゴリ: `interaction`

区分: 正常系

Given:

- an answer with a footnote is open in English

When:

- the language changes to Japanese

Then:

- the footnote heading and backlink have Japanese names

<a id="playwright-card-list-72"></a>

### PLAYWRIGHT-CARD-LIST-72 Announces the number of cards when the tag filter changes it

カテゴリ: `interaction`

区分: 正常系

Given:

- the count of three cards is a live region and the tag filter is open

When:

- tag A is selected with Space

Then:

- the live region changes to two cards and the selection is still announced

When:

- tag A is cleared with Space

Then:

- the live region changes back to three cards

When:

- the sort order changes

Then:

- the rows move and the count is not announced again

<a id="playwright-deck-filter-18"></a>

### PLAYWRIGHT-DECK-FILTER-18 Separate the focus outline from a selected tag

カテゴリ: `interaction`

区分: 正常系

Given:

- the focus outline is separate from a selected tag dark=false
- the focus outline is separate from a selected tag dark=true
- open tag filters in the light or dark theme

When:

- the keyboard selects tag A

Then:

- a gap separates the tag's fill from an outline that stands out from the background

<a id="playwright-card-list-114"></a>

### PLAYWRIGHT-CARD-LIST-114 Moves between cards with the arrow keys while the text is focused

カテゴリ: `interaction`

区分: 正常系

Given:

- the first of two cards is open and its back is wide code

When:

- the code is focused and ArrowRight is pressed

Then:

- the code scrolls sideways on the same card

When:

- the text is focused and ArrowRight is pressed with Control, Alt, Meta and Shift

Then:

- the same card stays open

When:

- `{key}` is pressed on its own

Then:

- the front of `{text}` is focused at `{position}`

<a id="playwright-card-list-93"></a>

### PLAYWRIGHT-CARD-LIST-93 Outlines filled buttons and notifications in forced colors

カテゴリ: `interaction`

区分: 正常系

Given:

- the browser forces the system's high contrast colors

When:

- the Card List opens

Then:

- Add card has an outline that stands out from the page

When:

- a warning notification arrives

Then:

- the notification has an outline that stands out from the page

When:

- Hello's delete action is requested

Then:

- Delete card has an outline that stands out from the dialog

<a id="playwright-card-list-115"></a>

### PLAYWRIGHT-CARD-LIST-115 Shortens a long front in the names of its controls

カテゴリ: `interaction`

区分: 正常系

Given:

- a Card whose front has more than 60 characters is listed

When:

- its actions menu is opened

Then:

- the button and the menu are named by the first 60 characters

When:

- the menu is closed and the Card is opened on its front

Then:

- the dialog has the short name and the whole front to read

<a id="playwright-card-list-113"></a>

### PLAYWRIGHT-CARD-LIST-113 Leave browser key combinations alone while page shortcuts open Settings and Decks

カテゴリ: `interaction`

区分: 正常系

Given:

- only s on its own opens Settings
- only t on its own opens Decks
- a deck's cards are listed

When:

- the key is pressed with Ctrl, Meta and Alt

Then:

- the card list stays open

When:

- the key is pressed on its own

Then:

- its page opens

<a id="playwright-card-list-116"></a>

### PLAYWRIGHT-CARD-LIST-116 Opens the editor on the side that was shown

カテゴリ: `interaction`

区分: 正常系

Given:

- Second is open on its back

When:

- Edit is selected on the back

Then:

- the editor starts on the back

When:

- Second is opened again and Edit is selected on the front

Then:

- the editor starts on the front

When:

- Edit is selected in the menu of the row

Then:

- the editor starts on the front as before

<a id="playwright-card-list-103"></a>

### PLAYWRIGHT-CARD-LIST-103 Shows a link of an unsupported type as text that keeps the answer open

カテゴリ: `interaction`

区分: 正常系

Given:

- an open math answer has a phone link, a mail link and a web link

When:

- the text of the phone link is pressed

Then:

- the answer stays open, and only the mail and web links are links

<a id="playwright-card-list-117"></a>

### PLAYWRIGHT-CARD-LIST-117 Copies the answer of a row as it was typed

カテゴリ: `interaction`

区分: 正常系

Given:

- a Card with Markdown, code and a formula on its back is listed

When:

- Copy answer is chosen in its menu with the keyboard

Then:

- success is announced, the menu closes and its button has focus
- the clipboard holds the source of the back with its notation and line breaks

<a id="playwright-card-list-118"></a>

### PLAYWRIGHT-CARD-LIST-118 Reports a failed copy and allows another try

カテゴリ: `interaction`

区分: 異常系

Given:

- the browser offers no clipboard

When:

- Copy answer is chosen for Second

Then:

- only the failure is reported on the same list

When:

- the clipboard is back and Copy answer is chosen again

Then:

- success is announced and Second's answer is on the clipboard

<a id="playwright-card-list-83"></a>

### PLAYWRIGHT-CARD-LIST-83 Renders a math front as formulas and scrolls a wide one using ArrowRight

カテゴリ: `interaction`

区分: 正常系

Given:

- a card of a math deck with formulas on its front is open on its back

When:

- Front is selected

Then:

- both formulas are drawn without their notation

When:

- the wide formula is focused and ArrowRight is pressed

Then:

- the formula scrolls sideways on the same side of the card

<a id="playwright-card-list-119"></a>

### PLAYWRIGHT-CARD-LIST-119 Keeps focus next to a deleted card

カテゴリ: `interaction`

区分: 正常系

Given:

- five cards are listed

When:

- Second is deleted with the keyboard

Then:

- the next card has focus

When:

- Fifth, the last card, is deleted

Then:

- the card before it has focus

When:

- every card that is left is deleted

Then:

- the heading of the empty list has focus

<a id="playwright-card-list-122"></a>

### PLAYWRIGHT-CARD-LIST-122 Marks a filter that failed to save and saves the same choice again

カテゴリ: `interaction`

区分: 異常系

Given:

- tag A is chosen and its save is rejected

When:

- the notification expires

Then:

- A stays chosen and is marked as not saved

When:

- the list is left and opened again

Then:

- the same choice is still marked as not saved

When:

- the choice is saved again with the keyboard

Then:

- the same choice is saved, the mark disappears and focus is on Filters

When:

- the list is left and opened again after the save

Then:

- the saved choice is shown without the mark
