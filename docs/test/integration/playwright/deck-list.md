# Deck List Playwright Integration テスト仕様書

## 目的

Check deck actions, counts, study availability, keyboard navigation and recovery. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-DECK-LIST-01 | interaction | 正常系 | [Add navigation and keyboard focus](#playwright-deck-list-01) |
| PLAYWRIGHT-DECK-LIST-02 | interaction | 正常系 | [Add navigation and keyboard focus](#playwright-deck-list-02) |
| PLAYWRIGHT-DECK-LIST-03 | render | 正常系 | [Japanese controls retain user deck names](#playwright-deck-list-03) |
| PLAYWRIGHT-DECK-LIST-04 | interaction | 正常系 | [View the chosen deck](#playwright-deck-list-04) |
| PLAYWRIGHT-DECK-LIST-05 | render | 正常系 | [Empty results keep all creation choices available](#playwright-deck-list-05) |
| PLAYWRIGHT-DECK-LIST-06 | render | 正常系 | [Explain review and new card counts](#playwright-deck-list-06) |
| PLAYWRIGHT-DECK-LIST-07 | interaction | 正常系 | [Download uses the selected deck and closes its menu](#playwright-deck-list-07) |
| PLAYWRIGHT-DECK-LIST-08 | interaction | 正常系 | [Open study history](#playwright-deck-list-08) |
| PLAYWRIGHT-DECK-LIST-09 | render | 正常系 | [List active and unstarted decks together](#playwright-deck-list-09) |
| PLAYWRIGHT-DECK-LIST-10 | interaction | 正常系 | [Add and deck menus are mutually exclusive](#playwright-deck-list-10) |
| PLAYWRIGHT-DECK-LIST-11 | interaction | 正常系 | [Add navigation and keyboard focus](#playwright-deck-list-11) |
| PLAYWRIGHT-DECK-LIST-12 | interaction | 正常系 | [Add navigation and keyboard focus](#playwright-deck-list-12) |
| PLAYWRIGHT-DECK-LIST-13 | render | 正常系 | [Pending sample bootstrap is not an empty result](#playwright-deck-list-13) |
| PLAYWRIGHT-DECK-LIST-14 | interaction | 異常系 | [Offer recovery from an initial data failure](#playwright-deck-list-14) |
| PLAYWRIGHT-DECK-LIST-15 | interaction | 正常系 | [Explain why no cards are due](#playwright-deck-list-15) |
| PLAYWRIGHT-DECK-LIST-16 | interaction | 正常系 | [Distinguish review and new study](#playwright-deck-list-16) |
| PLAYWRIGHT-DECK-LIST-17 | render | 正常系 | [Display study position](#playwright-deck-list-17) |
| PLAYWRIGHT-DECK-LIST-18 | interaction | 正常系 | [Open study independently of browsing](#playwright-deck-list-18) |
| PLAYWRIGHT-DECK-LIST-19 | interaction | 正常系 | [Apply actions to the selected deck](#playwright-deck-list-19) |
| PLAYWRIGHT-DECK-LIST-20 | render | 正常系 | [Local deck displays no remote synchronization marker](#playwright-deck-list-20) |
| PLAYWRIGHT-DECK-LIST-21 | render | 正常系 | [Pending deletion disables only its target and does not reopen its menu](#playwright-deck-list-21) |
| PLAYWRIGHT-DECK-LIST-22 | render | 正常系 | [Hide restart before a session starts](#playwright-deck-list-22) |
| PLAYWRIGHT-DECK-LIST-23 | interaction | 正常系 | [Navigate deck menus with arrow keys](#playwright-deck-list-23) |
| PLAYWRIGHT-DECK-LIST-24 | interaction | 正常系 | [Retain menu actions across focus changes](#playwright-deck-list-24) |
| PLAYWRIGHT-DECK-LIST-25 | interaction | 正常系 | [Moving focus outside a menu preserves its destination](#playwright-deck-list-25) |
| PLAYWRIGHT-DECK-LIST-26 | interaction | 正常系 | [Keep a menu closed when actions become available again](#playwright-deck-list-26) |
| PLAYWRIGHT-APP-LAYOUT-01 | interaction | 正常系 | [Fixed header stays above scrollable deck content](#playwright-app-layout-01) |
| PLAYWRIGHT-APP-LAYOUT-02 | render | 正常系 | [Fixed header stays above scrollable deck content](#playwright-app-layout-02) |
| PLAYWRIGHT-DECK-LIST-27 | interaction | 正常系 | [Reserved identifiers remain distinct across navigation and reload](#playwright-deck-list-27) |
| PLAYWRIGHT-DECK-LIST-28 | interaction | 正常系 | [Totals include active decks exactly once and ignore maximum and shuffle](#playwright-deck-list-28) |
| PLAYWRIGHT-DECK-LIST-29 | interaction | 正常系 | [Recompute counts and order when reviews become due](#playwright-deck-list-29) |
| PLAYWRIGHT-DECK-LIST-30 | interaction | 正常系 | [Close the add menu and restore focus](#playwright-deck-list-30) |
| PLAYWRIGHT-DECK-LIST-31 | interaction | 正常系 | [Keep all study groups usable across viewports](#playwright-deck-list-31) |
| PLAYWRIGHT-DECK-LIST-32 | render | 正常系 | [Sort by study state and review deadline](#playwright-deck-list-32) |
| PLAYWRIGHT-DECK-LIST-33 | interaction | 正常系 | [Distinguish empty data from synchronization and completion](#playwright-deck-list-33) |
| PLAYWRIGHT-DECK-LIST-34 | render | 正常系 | [Hide counts while preserving actions with scheduling off](#playwright-deck-list-34) |
| PLAYWRIGHT-DECK-LIST-35 | interaction | 正常系 | [Refresh review counts on state changes and page return](#playwright-deck-list-35) |
| PLAYWRIGHT-DECK-LIST-36 | interaction | 正常系 | [Create or import through an empty list](#playwright-deck-list-36) |
| PLAYWRIGHT-DECK-LIST-37 | interaction | 正常系 | [Multiple decks resume their independent existing card order and position](#playwright-deck-list-37) |
| PLAYWRIGHT-DECK-LIST-38 | interaction | 正常系 | [Continue accepts only the first activation: rejection=false](#playwright-deck-list-38) |
| PLAYWRIGHT-DECK-LIST-39 | interaction | 異常系 | [Continue accepts only the first activation: rejection=true](#playwright-deck-list-39) |
| PLAYWRIGHT-DECK-LIST-40 | interaction | 正常系 | [Read and cancel deletion of a long deck name](#playwright-deck-list-40) |
| PLAYWRIGHT-DECK-LIST-41 | interaction | 正常系 | [Deleting a deck closes confirmation and ends that deck's visible availability](#playwright-deck-list-41) |
| PLAYWRIGHT-DECK-LIST-42 | interaction | 異常系 | [A rejected deletion can be reopened and retried for the same deck](#playwright-deck-list-42) |
| PLAYWRIGHT-DECK-LIST-43 | interaction | 異常系 | [Deletion success remains successful when session cleanup fails](#playwright-deck-list-43) |
| PLAYWRIGHT-DECK-LIST-44 | interaction | 正常系 | [Export preserves every selected card field in one CSV record](#playwright-deck-list-44) |
| PLAYWRIGHT-DECK-LIST-45 | interaction | 正常系 | [Automatic sample creation survives returning to the list without duplication](#playwright-deck-list-45) |
| PLAYWRIGHT-DECK-LIST-46 | interaction | 正常系 | [Ignore late Continue results after navigation or account changes](#playwright-deck-list-46) |
| PLAYWRIGHT-DECK-LIST-47 | interaction | 正常系 | [Resumes the available session despite an ended session with a future client clock](#playwright-deck-list-47) |
| PLAYWRIGHT-DECK-LIST-48 | interaction | 異常系 | [Resumes the available session despite unreadable history](#playwright-deck-list-48) |
| PLAYWRIGHT-DECK-LIST-49 | interaction | 正常系 | [Open settings and import by keyboard](#playwright-deck-list-49) |
| PLAYWRIGHT-DECK-LIST-50 | interaction | 正常系 | [Keyboard Review opens existing settings without saving the deck or starting a study](#playwright-deck-list-50) |
| PLAYWRIGHT-DECK-LIST-51 | interaction | 正常系 | [Create a card in an empty deck](#playwright-deck-list-51) |
| PLAYWRIGHT-DECK-LIST-52 | render | 正常系 | [Keep primary actions beside counts on mobile](#playwright-deck-list-52) |
| PLAYWRIGHT-DECK-LIST-53 | interaction | 正常系 | [Route shortcuts wait until the deletion dialog closes](#playwright-deck-list-53) |
| PLAYWRIGHT-DECK-LIST-54 | interaction | 異常系 | [Explain why an empty deck cannot be downloaded](#playwright-deck-list-54) |
| PLAYWRIGHT-DECK-LIST-97 | interaction | 異常系 | [Ask for free storage space when a save fails because the browser storage is full](#playwright-deck-list-97) |
| PLAYWRIGHT-DECK-LIST-75 | render | 正常系 | [Primary actions keep an outline in forced colors](#playwright-deck-list-75) |
| PLAYWRIGHT-DECK-LIST-105 | interaction | 正常系 | [Edit a deck near the end of a long list on a short screen](#playwright-deck-list-105) |
| PLAYWRIGHT-DECK-LIST-95 | interaction | 正常系 | [Continue to the next disclosure when Tab closes an actions menu](#playwright-deck-list-95) |
| PLAYWRIGHT-DECK-LIST-96 | render | 正常系 | [Numbered deck names follow their numbers and the app language](#playwright-deck-list-96) |
| PLAYWRIGHT-DECK-LIST-102 | interaction | 正常系 | [Group the digits of a large deck's card count and study position](#playwright-deck-list-102) |

<a id="playwright-deck-list-01"></a>

### PLAYWRIGHT-DECK-LIST-01 Add navigation and keyboard focus

カテゴリ: `interaction`

区分: 正常系

Given:

- a populated deck list

When:

- Enter opens Add and arrow keys move to import

Then:

- Escape closes without navigating and restores focus

When:

- creation is selected

Then:

- the creation route has a name input

When:

- returning and choosing import

Then:

- import opens with an enabled file input

<a id="playwright-deck-list-02"></a>

### PLAYWRIGHT-DECK-LIST-02 Add navigation and keyboard focus

カテゴリ: `interaction`

区分: 正常系

Given:

- a populated deck list

When:

- Enter opens Add and arrow keys move to import

Then:

- Escape closes without navigating and restores focus

When:

- creation is selected

Then:

- the creation route has a name input

When:

- returning and choosing import

Then:

- import opens with an enabled file input

<a id="playwright-deck-list-03"></a>

### PLAYWRIGHT-DECK-LIST-03 Japanese controls retain user deck names

カテゴリ: `render`

区分: 正常系

Given:

- Japanese is selected

When:

- the deck list is displayed

Then:

- fixed labels translate and names do not

<a id="playwright-deck-list-04"></a>

### PLAYWRIGHT-DECK-LIST-04 View the chosen deck

カテゴリ: `interaction`

区分: 正常系

Given:

- Targeted operation: View
- Targeted operation: Edit
- Targeted operation: Study history
- Targeted operation: Open cards
- Targeted operation: Continue
- Targeted operation: Restart
- Targeted operation: Delete
- distinct decks and an active session in the selected deck

When:

- the selected deck's operation is chosen

Then:

- the operation uses the target deck and does not start a new session

Given:

- Browse and edit the other deck
- a second deck with a different card and display format

When:

- View is selected on the second deck

Then:

- only that deck's card is viewed

When:

- returning to edit the same second deck

Then:

- its saved values are shown

<a id="playwright-deck-list-05"></a>

### PLAYWRIGHT-DECK-LIST-05 Empty results keep all creation choices available

カテゴリ: `render`

区分: 正常系

Given:

- no decks and completed bootstrap

When:

- the list and Add menu are displayed

Then:

- both Add choices are enabled

<a id="playwright-deck-list-06"></a>

### PLAYWRIGHT-DECK-LIST-06 Explain review and new card counts

カテゴリ: `render`

区分: 正常系

Given:

- Review counts and their explanation use all loaded decks
- two due and three new cards in the first deck

When:

- the count explanation is opened

Then:

- totals and the source of counts are visible

Given:

- Aggregate review counts retain the five-due five-new display variant
- due and new cards across three loaded decks

When:

- About counts is opened

Then:

- the aggregate and explanatory text are displayed

<a id="playwright-deck-list-07"></a>

### PLAYWRIGHT-DECK-LIST-07 Download uses the selected deck and closes its menu

カテゴリ: `interaction`

区分: 正常系

Given:

- a populated deck list

When:

- Download is selected

Then:

- one download contains the target card and filename

<a id="playwright-deck-list-08"></a>

### PLAYWRIGHT-DECK-LIST-08 Open study history

カテゴリ: `interaction`

区分: 正常系

Given:

- Targeted operation: View
- Targeted operation: Edit
- Targeted operation: Study history
- Targeted operation: Open cards
- Targeted operation: Continue
- Targeted operation: Restart
- Targeted operation: Delete
- distinct decks and an active session in the selected deck

When:

- the selected deck's operation is chosen

Then:

- the operation uses the target deck and does not start a new session

Given:

- The header opens study history
- a populated deck list

When:

- the header's Study history button is activated

Then:

- the real history route and date range controls appear

<a id="playwright-deck-list-09"></a>

### PLAYWRIGHT-DECK-LIST-09 List active and unstarted decks together

カテゴリ: `render`

区分: 正常系

Given:

- Study position: active
- Study position: position
- Study position: unknown-time
- an active session and an unstarted deck

When:

- the deck list is displayed

Then:

- position, card counts, and accessible description are distinct

<a id="playwright-deck-list-10"></a>

### PLAYWRIGHT-DECK-LIST-10 Add and deck menus are mutually exclusive

カテゴリ: `interaction`

区分: 正常系

Given:

- two decks

When:

- another menu trigger is activated

Then:

- exactly one menu remains and its trigger is expanded

<a id="playwright-deck-list-11"></a>

### PLAYWRIGHT-DECK-LIST-11 Add navigation and keyboard focus

カテゴリ: `interaction`

区分: 正常系

Given:

- a populated deck list

When:

- Enter opens Add and arrow keys move to import

Then:

- Escape closes without navigating and restores focus

When:

- creation is selected

Then:

- the creation route has a name input

When:

- returning and choosing import

Then:

- import opens with an enabled file input

<a id="playwright-deck-list-12"></a>

### PLAYWRIGHT-DECK-LIST-12 Add navigation and keyboard focus

カテゴリ: `interaction`

区分: 正常系

Given:

- a populated deck list

When:

- Enter opens Add and arrow keys move to import

Then:

- Escape closes without navigating and restores focus

When:

- creation is selected

Then:

- the creation route has a name input

When:

- returning and choosing import

Then:

- import opens with an enabled file input

<a id="playwright-deck-list-13"></a>

### PLAYWRIGHT-DECK-LIST-13 Pending sample bootstrap is not an empty result

カテゴリ: `render`

区分: 正常系

Given:

- sample creation is waiting on external I/O

When:

- the deck list is displayed

Then:

- checking is shown without a confirmed empty message

<a id="playwright-deck-list-14"></a>

### PLAYWRIGHT-DECK-LIST-14 Offer recovery from an initial data failure

カテゴリ: `interaction`

区分: 異常系

Given:

- Bootstrap failure recovery: Retry
- Bootstrap failure recovery: Create deck
- Bootstrap failure recovery: Import decks
- sample bootstrap has failed and the list alone reports it

When:

- a recovery action is selected

Then:

- the requested recovery route or sample is usable

<a id="playwright-deck-list-15"></a>

### PLAYWRIGHT-DECK-LIST-15 Explain why no cards are due

カテゴリ: `interaction`

区分: 正常系

Given:

- Explain zero review cards: no-held
- Explain zero review cards: no-matches
- Explain zero review cards: future
- a deck with the corresponding zero-review reason

When:

- the reason disclosure is opened

Then:

- the specific explanation and the deck's next action remain available

Given:

- Distinguish new cards from waiting for a review
- new cards and a separate future-review deck

When:

- the future review reason is expanded

Then:

- fresh and future-review cards offer different actions

<a id="playwright-deck-list-16"></a>

### PLAYWRIGHT-DECK-LIST-16 Distinguish review and new study

カテゴリ: `interaction`

区分: 正常系

Given:

- Study targets Japanese verbs
- Study targets Other deck
- due and new cards belong to distinct decks

When:

- the primary study action is selected

Then:

- only the selected deck's study setup is opened

Given:

- Primary action distinguishes 0 due and two new cards
- Primary action distinguishes 1 due and two new cards
- a deck with two new cards and the stated due count

When:

- the primary action is activated

Then:

- the selected deck's study setup reflects both groups

<a id="playwright-deck-list-17"></a>

### PLAYWRIGHT-DECK-LIST-17 Display study position

カテゴリ: `render`

区分: 正常系

Given:

- Study position: active
- Study position: position
- Study position: unknown-time
- an active session and an unstarted deck

When:

- the deck list is displayed

Then:

- position, card counts, and accessible description are distinct

<a id="playwright-deck-list-18"></a>

### PLAYWRIGHT-DECK-LIST-18 Open study independently of browsing

カテゴリ: `interaction`

区分: 正常系

Given:

- Study targets Japanese verbs
- Study targets Other deck
- due and new cards belong to distinct decks

When:

- the primary study action is selected

Then:

- only the selected deck's study setup is opened

Given:

- Primary study does not activate the card-list row
- a deck with 24 held cards

When:

- the Study button is selected

Then:

- study setup is shown without the Card List

<a id="playwright-deck-list-19"></a>

### PLAYWRIGHT-DECK-LIST-19 Apply actions to the selected deck

カテゴリ: `interaction`

区分: 正常系

Given:

- Study targets Japanese verbs
- Study targets Other deck
- due and new cards belong to distinct decks

When:

- the primary study action is selected

Then:

- only the selected deck's study setup is opened

Given:

- Targeted operation: View
- Targeted operation: Edit
- Targeted operation: Study history
- Targeted operation: Open cards
- Targeted operation: Continue
- Targeted operation: Restart
- Targeted operation: Delete
- distinct decks and an active session in the selected deck

When:

- the selected deck's operation is chosen

Then:

- the operation uses the target deck and does not start a new session

Given:

- Browse and edit the other deck
- a second deck with a different card and display format

When:

- View is selected on the second deck

Then:

- only that deck's card is viewed

When:

- returning to edit the same second deck

Then:

- its saved values are shown

<a id="playwright-deck-list-20"></a>

### PLAYWRIGHT-DECK-LIST-20 Local deck displays no remote synchronization marker

カテゴリ: `render`

区分: 正常系

Given:

- a local deck

When:

- the list is displayed

Then:

- the deck's action remains available without remote indicators

<a id="playwright-deck-list-21"></a>

### PLAYWRIGHT-DECK-LIST-21 Pending deletion disables only its target and does not reopen its menu

カテゴリ: `render`

区分: 正常系

Given:

- deletion is held until a controlled failure

When:

- deletion is confirmed

Then:

- only the target row is busy and every target control is disabled

When:

- the pending operation fails

Then:

- controls recover and the menu stays closed until opened again

<a id="playwright-deck-list-22"></a>

### PLAYWRIGHT-DECK-LIST-22 Hide restart before a session starts

カテゴリ: `render`

区分: 正常系

Given:

- Deck menu keyboard and restart: active=false
- Deck menu keyboard and restart: active=true
- the selected deck has the stated study status

When:

- the deck menu is opened

Then:

- its initial focus and ordered actions match the study status

<a id="playwright-deck-list-23"></a>

### PLAYWRIGHT-DECK-LIST-23 Navigate deck menus with arrow keys

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck menu keyboard and restart: active=false
- Deck menu keyboard and restart: active=true
- the selected deck has the stated study status

When:

- the deck menu is opened

Then:

- its initial focus and ordered actions match the study status

<a id="playwright-deck-list-24"></a>

### PLAYWRIGHT-DECK-LIST-24 Retain menu actions across focus changes

カテゴリ: `interaction`

区分: 正常系

Given:

- Actions survive transient blur: Download
- Actions survive transient blur: Edit
- Actions survive transient blur: Delete
- the second deck's open menu

When:

- focus briefly leaves the item then enters another item

Then:

- the chosen operation executes for the selected deck

Given:

- Arrow navigation can execute Edit without transient menu closure
- an unstarted deck menu

When:

- two arrow presses reach Edit and Enter activates it

Then:

- the selected deck editor opens

<a id="playwright-deck-list-25"></a>

### PLAYWRIGHT-DECK-LIST-25 Moving focus outside a menu preserves its destination

カテゴリ: `interaction`

区分: 正常系

Given:

- an open deck menu

When:

- focus moves to Add

Then:

- the menu closes without stealing focus

<a id="playwright-deck-list-26"></a>

### PLAYWRIGHT-DECK-LIST-26 Keep a menu closed when actions become available again

カテゴリ: `interaction`

区分: 正常系

Given:

- Pending deletion disables only its target and does not reopen its menu
- deletion is held until a controlled failure

When:

- deletion is confirmed

Then:

- only the target row is busy and every target control is disabled

When:

- the pending operation fails

Then:

- controls recover and the menu stays closed until opened again

Given:

- A menu closes when its deck becomes pending and remains closed after recovery
- an open active-deck menu and a held Continue operation

When:

- the existing Continue control receives activation without moving menu focus

Then:

- pending disables its trigger and closes the existing menu

When:

- the session ends on another device before the operation settles

Then:

- the list stays and enabling the trigger does not reopen its old menu

<a id="playwright-app-layout-01"></a>

### PLAYWRIGHT-APP-LAYOUT-01 Fixed header stays above scrollable deck content

カテゴリ: `interaction`

区分: 正常系

Given:

- a narrow viewport and forty decks

When:

- initial content is displayed

Then:

- the first card starts below the header

When:

- the content is scrolled down

Then:

- the header is fixed and the first deck action remains below it

<a id="playwright-app-layout-02"></a>

### PLAYWRIGHT-APP-LAYOUT-02 Fixed header stays above scrollable deck content

カテゴリ: `render`

区分: 正常系

Given:

- a narrow viewport and forty decks

When:

- initial content is displayed

Then:

- the first card starts below the header

When:

- the content is scrolled down

Then:

- the header is fixed and the first deck action remains below it

<a id="playwright-deck-list-27"></a>

### PLAYWRIGHT-DECK-LIST-27 Reserved identifiers remain distinct across navigation and reload

カテゴリ: `interaction`

区分: 正常系

Given:

- plain and reserved-character deck identifiers

When:

- the selected deck's name is activated

Then:

- the identifier is encoded without query or fragment

When:

- entering the same route through the selected entry method

Then:

- only the selected deck's cards are displayed without writes

<a id="playwright-deck-list-28"></a>

### PLAYWRIGHT-DECK-LIST-28 Totals include active decks exactly once and ignore maximum and shuffle

カテゴリ: `interaction`

区分: 正常系

Given:

- all study states and a maximum of one card with shuffle enabled

When:

- the count explanation is opened

Then:

- all loaded deck counts share the same saved-filter scope

<a id="playwright-deck-list-29"></a>

### PLAYWRIGHT-DECK-LIST-29 Recompute counts and order when reviews become due

カテゴリ: `interaction`

区分: 正常系

Given:

- deadline arrival changes the eligible section and preserves study content
- a future deck whose deadline follows all currently due cards

When:

- the deadline arrives with the list open

Then:

- the deck joins the due section and totals change without persistence

Given:

- Review deadlines update counts without writes
- one due card, one new card and a deadline one second away

When:

- focus refreshes counts before the deadline

Then:

- the future card is not due

When:

- the deadline arrives

Then:

- counts update with no card or session changes

<a id="playwright-deck-list-30"></a>

### PLAYWRIGHT-DECK-LIST-30 Close the add menu and restore focus

カテゴリ: `interaction`

区分: 正常系

Given:

- Add dismisses through Escape and restores focus at 375px
- Add dismisses through Close menu and restores focus at 375px
- Add dismisses through background and restores focus at 375px
- Add dismisses through Escape and restores focus at 1280px
- the populated deck list at the selected viewport

When:

- Add opens and keyboard navigation moves between actions

Then:

- dismissal restores Add without running any action

When:

- Add and a deck menu are opened in succession

Then:

- only the current menu remains open

<a id="playwright-deck-list-31"></a>

### PLAYWRIGHT-DECK-LIST-31 Keep all study groups usable across viewports

カテゴリ: `interaction`

区分: 正常系

Given:

- groups every deck once with stable order at 375px en dark=false
- groups every deck once with stable order at 1280px en dark=false
- groups every deck once with stable order at 375px en dark=true
- groups every deck once with stable order at 1280px en dark=true
- groups every deck once with stable order at 375px ja dark=false
- groups every deck once with stable order at 1280px ja dark=false
- groups every deck once with stable order at 375px ja dark=true
- groups every deck once with stable order at 1280px ja dark=true
- active, due, new, empty, filtered and future decks with distinct sorting keys

When:

- the user inspects the list sections and their primary actions

Then:

- active decks come first, due decks precede new decks, and names identify each deck once

When:

- a deck name is activated

Then:

- only that deck's card list opens

<a id="playwright-deck-list-32"></a>

### PLAYWRIGHT-DECK-LIST-32 Sort by study state and review deadline

カテゴリ: `render`

区分: 正常系

Given:

- groups every deck once with stable order at 375px en dark=false
- groups every deck once with stable order at 1280px en dark=false
- groups every deck once with stable order at 375px en dark=true
- groups every deck once with stable order at 1280px en dark=true
- groups every deck once with stable order at 375px ja dark=false
- groups every deck once with stable order at 1280px ja dark=false
- groups every deck once with stable order at 375px ja dark=true
- groups every deck once with stable order at 1280px ja dark=true
- active, due, new, empty, filtered and future decks with distinct sorting keys

When:

- the user inspects the list sections and their primary actions

Then:

- active decks come first, due decks precede new decks, and names identify each deck once

When:

- a deck name is activated

Then:

- only that deck's card list opens

<a id="playwright-deck-list-33"></a>

### PLAYWRIGHT-DECK-LIST-33 Distinguish empty data from synchronization and completion

カテゴリ: `interaction`

区分: 正常系

Given:

- distinguishes zero-review reason no-held without declaring completion
- distinguishes zero-review reason no-matches without declaring completion
- distinguishes zero-review reason future without declaring completion
- a deck with the specified zero-review state

When:

- the user expands the zero-review explanation

Then:

- the explanation and available next action reflect held data

<a id="playwright-deck-list-34"></a>

### PLAYWRIGHT-DECK-LIST-34 Hide counts while preserving actions with scheduling off

カテゴリ: `render`

区分: 正常系

Given:

- recomputes review information after disabled changes
- recomputes review information after cards changes
- recomputes review information after filter changes
- recomputes review information after deck changes
- review counts from the current loaded card data

When:

- the corresponding application state changes

Then:

- displayed review state updates without starting or moving study

<a id="playwright-deck-list-35"></a>

### PLAYWRIGHT-DECK-LIST-35 Refresh review counts on state changes and page return

カテゴリ: `interaction`

区分: 正常系

Given:

- recomputes review information after disabled changes
- recomputes review information after cards changes
- recomputes review information after filter changes
- recomputes review information after deck changes
- review counts from the current loaded card data

When:

- the corresponding application state changes

Then:

- displayed review state updates without starting or moving study

<a id="playwright-deck-list-36"></a>

### PLAYWRIGHT-DECK-LIST-36 Create or import through an empty list

カテゴリ: `interaction`

区分: 正常系

Given:

- empty lists offer Create deck through Add
- empty lists offer Import decks through Add
- no decks and sample creation disabled

When:

- Add opens and the keyboard selects the requested action

Then:

- the requested screen opens without creating a deck

<a id="playwright-deck-list-37"></a>

### PLAYWRIGHT-DECK-LIST-37 Multiple decks resume their independent existing card order and position

カテゴリ: `interaction`

区分: 正常系

Given:

- two independently resumable decks

When:

- Continue selects the corresponding saved deck

Then:

- its original position resumes without replacing either study

When:

- the user returns to the deck list

Then:

- both independent Continue actions are available

<a id="playwright-deck-list-38"></a>

### PLAYWRIGHT-DECK-LIST-38 Continue accepts only the first activation: rejection=false

カテゴリ: `interaction`

区分: 正常系

Given:

- two resumable decks and a delayed external touch operation

When:

- Continue is activated and both buttons receive repeated activation

Then:

- only the selected deck has pending feedback and all Continue buttons are locked

When:

- the original operation settles

Then:

- only the accepted deck resumes at its saved card

<a id="playwright-deck-list-39"></a>

### PLAYWRIGHT-DECK-LIST-39 Continue accepts only the first activation: rejection=true

カテゴリ: `interaction`

区分: 異常系

Given:

- two resumable decks and a delayed external touch operation

When:

- Continue is activated and both buttons receive repeated activation

Then:

- only the selected deck has pending feedback and all Continue buttons are locked

When:

- the original operation settles

Then:

- the failure is announced and only the accepted deck resumes at its saved card

When:

- the user goes back to the deck list

Then:

- every deck can be continued and no other request was made

When:

- the other deck is continued

Then:

- only the accepted deck resumes at its saved card

<a id="playwright-deck-list-40"></a>

### PLAYWRIGHT-DECK-LIST-40 Read and cancel deletion of a long deck name

カテゴリ: `interaction`

区分: 正常系

Given:

- Long deletion content and cancellation remain reachable at height 360
- Long deletion content and cancellation remain reachable at height 640
- a long-name deck with a saved active session

When:

- the dialog's heading and independently scrolling name are read

Then:

- the name's end and each warning remain reachable

When:

- keyboard navigation reaches both actions and returns to Cancel

Then:

- cancellation restores the trigger without changing any prepared data

<a id="playwright-deck-list-41"></a>

### PLAYWRIGHT-DECK-LIST-41 Deleting a deck closes confirmation and ends that deck's visible availability

カテゴリ: `interaction`

区分: 正常系

Given:

- a deck with cards and an active study alongside another deck

When:

- the selected deck deletion is confirmed

Then:

- success removes that deck and its available resume operation while another deck remains

<a id="playwright-deck-list-42"></a>

### PLAYWRIGHT-DECK-LIST-42 A rejected deletion can be reopened and retried for the same deck

カテゴリ: `interaction`

区分: 異常系

Given:

- the first delete is rejected and the next explicit request can succeed

When:

- deletion is first confirmed

Then:

- failure leaves the deck available and closes the rejected dialog

When:

- the user opens a new delete dialog and confirms again

Then:

- successful retry removes the same deck while preserving the other deck

<a id="playwright-deck-list-43"></a>

### PLAYWRIGHT-DECK-LIST-43 Deletion success remains successful when session cleanup fails

カテゴリ: `interaction`

区分: 異常系

Given:

- a deck whose external session cleanup rejects

When:

- deck deletion is confirmed

Then:

- the target disappears with only the cleanup-specific warning

<a id="playwright-deck-list-44"></a>

### PLAYWRIGHT-DECK-LIST-44 Export preserves every selected card field in one CSV record

カテゴリ: `interaction`

区分: 正常系

Given:

- cards with commas, quotes, newlines, tags and Japanese text

When:

- Download is selected

Then:

- the CSV filename and logical records preserve all fields

<a id="playwright-deck-list-45"></a>

### PLAYWRIGHT-DECK-LIST-45 Automatic sample creation survives returning to the list without duplication

カテゴリ: `interaction`

区分: 正常系

Given:

- an empty account with automatic sample creation enabled

When:

- sample generation completes and the user returns from settings

Then:

- one sample deck and its complete CSV remain available

<a id="playwright-deck-list-46"></a>

### PLAYWRIGHT-DECK-LIST-46 Ignore late Continue results after navigation or account changes

カテゴリ: `interaction`

区分: 正常系

Given:

- delayed Continue cannot leave the current navigation destination
- delayed Continue cannot leave the current account destination
- Continue is waiting for a linked account's saved session

When:

- the user leaves or changes account before the old response arrives

Then:

- the old deck's study route never replaces the current screen

<a id="playwright-deck-list-47"></a>

### PLAYWRIGHT-DECK-LIST-47 Resumes the available session despite an ended session with a future client clock

カテゴリ: `interaction`

区分: 正常系

Given:

- an available session and an irrelevant prior session result

When:

- Continue is selected and its response succeeds

Then:

- the original card and position resume without a new study

<a id="playwright-deck-list-48"></a>

### PLAYWRIGHT-DECK-LIST-48 Resumes the available session despite unreadable history

カテゴリ: `interaction`

区分: 異常系

Given:

- an available session and an irrelevant prior session result

When:

- Continue is selected and its response succeeds

Then:

- the original card and position resume without a new study

<a id="playwright-deck-list-49"></a>

### PLAYWRIGHT-DECK-LIST-49 Open settings and import by keyboard

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck list shortcut s opens /settings without changing saved data
- Deck list shortcut i opens /import without changing saved data
- a populated deck list

When:

- the list shortcut is pressed

Then:

- the requested real route opens and data stay unchanged

<a id="playwright-deck-list-50"></a>

### PLAYWRIGHT-DECK-LIST-50 Keyboard Review opens existing settings without saving the deck or starting a study

カテゴリ: `interaction`

区分: 正常系

Given:

- the loaded deck has one due and one new card

When:

- counts are explained and Review is activated with Enter

Then:

- the selected deck's start route is shown with all data unchanged

<a id="playwright-deck-list-51"></a>

### PLAYWRIGHT-DECK-LIST-51 Create a card in an empty deck

カテゴリ: `interaction`

区分: 正常系

Given:

- An empty deck offers Add cards instead of Study: en
- An empty deck offers Add cards instead of Study: ja
- one deck with cards and one empty deck, neither being studied
- the empty deck offers Add cards and the other deck keeps Study

When:

- Add cards is chosen on the empty deck

Then:

- card creation opens for that deck without writes

<a id="playwright-deck-list-52"></a>

### PLAYWRIGHT-DECK-LIST-52 Keep primary actions beside counts on mobile

カテゴリ: `render`

区分: 正常系

Given:

- The primary action shares the count row on a phone: empty-deck
- The primary action shares the count row on a phone: review
- a 375x812 screen

When:

- the deck list opens in Japanese

Then:

- `{action}` sits to the right of the count without overlap

<a id="playwright-deck-list-53"></a>

### PLAYWRIGHT-DECK-LIST-53 Route shortcuts wait until the deletion dialog closes

カテゴリ: `interaction`

区分: 正常系

Given:

- the deletion of a deck waits for confirmation

When:

- the Settings and Import shortcuts are pressed

Then:

- the dialog stays open on the deck list without writes

When:

- the deletion is canceled and both keys are pressed with Ctrl, Meta and Alt

Then:

- the deck list stays open

When:

- the Settings shortcut is pressed again

Then:

- Settings opens

<a id="playwright-deck-list-54"></a>

### PLAYWRIGHT-DECK-LIST-54 Explain why an empty deck cannot be downloaded

カテゴリ: `interaction`

区分: 異常系

Given:

- Download on an empty deck saves no file and says why: en
- Download on an empty deck saves no file and says why: ja
- a deck without cards

When:

- Download is selected

Then:

- a notification gives the reason and no file or data is written

<a id="playwright-deck-list-97"></a>

### PLAYWRIGHT-DECK-LIST-97 Ask for free storage space when a save fails because the browser storage is full

カテゴリ: `interaction`

区分: 異常系

Given:

- asks for free storage space when deleting a deck fails
- asks for free storage space when continuing a study session fails
- asks for free storage space when creating a deck in Japanese fails
- asks for free storage space when editing a deck fails
- asks for free storage space when changing the tag filter fails
- asks for free storage space when deleting a card fails
- asks for free storage space when creating a card fails
- asks for free storage space when editing a card fails
- asks for free storage space when starting a study session fails
- asks for free storage space when rating a card fails
- asks for free storage space when skipping a card fails
- the screen of the operation is open and the browser storage has no room for a write

When:

- the operation is saved

Then:

- the message asks for free storage space instead of a connection check

<a id="playwright-deck-list-75"></a>

### PLAYWRIGHT-DECK-LIST-75 Primary actions keep an outline in forced colors

カテゴリ: `render`

区分: 正常系

Given:

- the browser forces the system's high contrast colors

When:

- a deck being studied and an unstarted deck are listed

Then:

- `{action}` has an outline that stands out from its deck

<a id="playwright-deck-list-105"></a>

### PLAYWRIGHT-DECK-LIST-105 Edit a deck near the end of a long list on a short screen

カテゴリ: `interaction`

区分: 正常系

Given:

- A deck near the end of a long list is edited from its menu at 568 by 320: mouse
- A deck near the end of a long list is edited from its menu at 568 by 320: keyboard
- forty decks on a 568 by 320 screen with the chosen deck below the visible part

When:

- the deck's menu button is reached with the `{input}`

Then:

- nothing covers the button

When:

- the menu is opened

Then:

- its sheet covers the list and the first action has focus

When:

- Edit is reached with the `{input}`

Then:

- nothing covers Edit

When:

- Edit is chosen

Then:

- the chosen deck opens for editing

<a id="playwright-deck-list-95"></a>

### PLAYWRIGHT-DECK-LIST-95 Continue to the next disclosure when Tab closes an actions menu

カテゴリ: `interaction`

区分: 正常系

Given:

- Tab from the open Add menu reaches About counts
- Tab from the open Open actions for Japanese verbs menu reaches No due or new cards
- Tab from the closed menu button reaches the disclosure

When:

- the menu is opened with Enter and left with Tab

Then:

- the menu closes and the same disclosure receives focus

<a id="playwright-deck-list-96"></a>

### PLAYWRIGHT-DECK-LIST-96 Numbered deck names follow their numbers and the app language

カテゴリ: `render`

区分: 正常系

Given:

- a System-language user whose unstudied decks have English and Japanese names with and without lesson numbers

When:

- the deck list is displayed in English

Then:

- the English and the Japanese lessons each run 1, 2 and 10

When:

- the app language changes to Japanese

Then:

- Japanese words without numbers follow the Japanese order

<a id="playwright-deck-list-102"></a>

### PLAYWRIGHT-DECK-LIST-102 Group the digits of a large deck's card count and study position

カテゴリ: `interaction`

区分: 正常系

Given:

- A deck of 1,500 cards groups its digits while it is listed and studied: en
- A deck of 1,500 cards groups its digits while it is listed and studied: ja
- a study of 1,500 cards that stopped at the second card

When:

- the deck list is displayed

Then:

- the card count and the study position read 1,500

When:

- the study is continued

Then:

- the visible and the spoken position read 1,500 too
