# Deck View Playwright Integration テスト仕様書

## 目的

Check deck reading, filters, playback and navigation across cards. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-CARD-PLAYER-01 | interaction | 正常系 | [Reads, selects and edge-scrolls a long answer without moving cards](#playwright-card-player-01) |
| PLAYWRIGHT-CARD-PLAYER-02 | interaction | 正常系 | [Reads, selects and edge-scrolls a long answer without moving cards](#playwright-card-player-02) |
| PLAYWRIGHT-CARD-PLAYER-03 | interaction | 正常系 | [Separates Space playback, taps and swipe keyboard controls](#playwright-card-player-03) |
| PLAYWRIGHT-CARD-PLAYER-04 | interaction | 正常系 | [Keeps answer chrome and edge navigation independent](#playwright-card-player-04) |
| PLAYWRIGHT-CARD-PLAYER-05 | interaction | 正常系 | [Toggles individual viewing settings and restores help](#playwright-card-player-05) |
| PLAYWRIGHT-CARD-PLAYER-06 | render | 正常系 | [Keeps answer chrome and edge navigation independent](#playwright-card-player-06) |
| PLAYWRIGHT-CARD-PLAYER-07 | render | 正常系 | [Keeps answer chrome and edge navigation independent](#playwright-card-player-07) |
| PLAYWRIGHT-CARD-PLAYER-08 | interaction | 正常系 | [Keeps answer chrome and edge navigation independent](#playwright-card-player-08) |
| PLAYWRIGHT-CARD-PLAYER-09 | interaction | 正常系 | [Reads, selects and edge-scrolls a long answer without moving cards](#playwright-card-player-09) |
| PLAYWRIGHT-CARD-PLAYER-10 | interaction | 正常系 | [Toggles individual viewing settings and restores help](#playwright-card-player-10) |
| PLAYWRIGHT-CARD-PLAYER-11 | interaction | 正常系 | [Toggles individual viewing settings and restores help](#playwright-card-player-11) |
| PLAYWRIGHT-CARD-PLAYER-12 | interaction | 正常系 | [Preserves reading when its shortcut is hidden](#playwright-card-player-12) |
| PLAYWRIGHT-CARD-PLAYER-13 | interaction | 正常系 | [Preserves reading when its shortcut is hidden](#playwright-card-player-13) |
| PLAYWRIGHT-CARD-PLAYER-14 | interaction | 正常系 | [Separates Space playback, taps and swipe keyboard controls](#playwright-card-player-14) |
| PLAYWRIGHT-CARD-PLAYER-15 | interaction | 正常系 | [Toggles individual viewing settings and restores help](#playwright-card-player-15) |
| PLAYWRIGHT-CARD-PLAYER-16 | interaction | 正常系 | [Explains unavailable playback without starting it](#playwright-card-player-16) |
| PLAYWRIGHT-CARD-PLAYER-17 | render | 正常系 | [Show only the chosen bottom controls](#playwright-card-player-17) |
| PLAYWRIGHT-CARD-PLAYER-18 | interaction | 正常系 | [Ignores vertical rating gestures and suppresses trailing answer clicks](#playwright-card-player-18) |
| PLAYWRIGHT-CARD-PLAYER-19 | interaction | 正常系 | [Accepts one primary drag and rejects middle and secondary drags with hidden buttons](#playwright-card-player-19) |
| PLAYWRIGHT-CARD-PLAYER-20 | interaction | 正常系 | [Accepts one primary drag and rejects middle and secondary drags with hidden buttons](#playwright-card-player-20) |
| PLAYWRIGHT-CARD-PLAYER-21 | interaction | 正常系 | [Accepts one primary drag and rejects middle and secondary drags with hidden buttons](#playwright-card-player-21) |
| PLAYWRIGHT-CARD-PLAYER-22 | interaction | 正常系 | [Ignores vertical rating gestures and suppresses trailing answer clicks](#playwright-card-player-22) |
| PLAYWRIGHT-CARD-PLAYER-23 | render | 正常系 | [Distinguishes unstudied cards from numeric FSRS difficulty](#playwright-card-player-23) |
| PLAYWRIGHT-CARD-PLAYER-24 | render | 正常系 | [Center the front across display options and safe areas](#playwright-card-player-24) |
| PLAYWRIGHT-CARD-PLAYER-25 | render | 正常系 | [Uses application colors for dark mathematical answers](#playwright-card-player-25) |
| PLAYWRIGHT-CARD-PLAYER-26 | interaction | 正常系 | [Keeps narrow actions below the back shortcut and inside the viewport](#playwright-card-player-26) |
| PLAYWRIGHT-CARD-PLAYER-27 | interaction | 正常系 | [Keep reading scrolls separate from card navigation](#playwright-card-player-27) |
| PLAYWRIGHT-CARD-PLAYER-28 | interaction | 正常系 | [Keeps selected text in reading mode](#playwright-card-player-28) |
| PLAYWRIGHT-CARD-PLAYER-29 | interaction | 正常系 | [Distinguishes Space from explicit reading text tap](#playwright-card-player-29) |
| PLAYWRIGHT-CARD-PLAYER-30 | interaction | 正常系 | [Preserves permitted answer click and horizontal swipe](#playwright-card-player-30) |
| PLAYWRIGHT-CARD-PLAYER-31 | interaction | 正常系 | [Toggle the edit action](#playwright-card-player-31) |
| PLAYWRIGHT-CARD-PLAYER-32 | render | 正常系 | [Omits edit settings when there is no edit operation](#playwright-card-player-32) |
| PLAYWRIGHT-CARD-PLAYER-33 | render | 正常系 | [Keep the answer clear of front controls](#playwright-card-player-33) |
| PLAYWRIGHT-CARD-PLAYER-34 | interaction | 正常系 | [Forwards overlay wheel input and clicks only the requested edge](#playwright-card-player-34) |
| PLAYWRIGHT-CARD-PLAYER-35 | interaction | 正常系 | [Requests every toolbar action and restores focus](#playwright-card-player-35) |
| PLAYWRIGHT-CARD-PLAYER-36 | interaction | 正常系 | [Retain a way to reopen Help](#playwright-card-player-36) |
| PLAYWRIGHT-CARD-PLAYER-37 | interaction | 正常系 | [Reflects a reading mode change](#playwright-card-player-37) |
| PLAYWRIGHT-CARD-PLAYER-38 | interaction | 正常系 | [Hides the reading shortcut without changing reading mode](#playwright-card-player-38) |
| PLAYWRIGHT-CARD-PLAYER-39 | interaction | 正常系 | [Preserve shortcut visibility combinations](#playwright-card-player-39) |
| PLAYWRIGHT-CARD-PLAYER-40 | interaction | 正常系 | [Toggle all card details together](#playwright-card-player-40) |
| PLAYWRIGHT-CARD-PLAYER-41 | interaction | 正常系 | [Explains unavailable playback without requesting it](#playwright-card-player-41) |
| PLAYWRIGHT-CARD-PLAYER-42 | render | 正常系 | [Display the selected bottom actions](#playwright-card-player-42) |
| PLAYWRIGHT-CARD-PLAYER-43 | interaction | 正常系 | [Ignores forbidden answer swipes and suppresses trailing click](#playwright-card-player-43) |
| PLAYWRIGHT-CARD-PLAYER-44 | interaction | 正常系 | [Swipes the front when direction buttons are hidden](#playwright-card-player-44) |
| PLAYWRIGHT-CARD-PLAYER-45 | interaction | 正常系 | [Ignores secondary buttons and suppresses primary trailing click](#playwright-card-player-45) |
| PLAYWRIGHT-CARD-PLAYER-46 | interaction | 正常系 | [Ignores secondary buttons and suppresses primary trailing click](#playwright-card-player-46) |
| PLAYWRIGHT-CARD-PLAYER-47 | interaction | 正常系 | [Ignores forbidden answer swipes and suppresses trailing click](#playwright-card-player-47) |
| PLAYWRIGHT-CARD-PLAYER-48 | render | 正常系 | [Distinguish unrated cards from FSRS difficulty](#playwright-card-player-48) |
| PLAYWRIGHT-CARD-PLAYER-49 | interaction | 正常系 | [Contains help focus and returns it on Escape widget-default](#playwright-card-player-49) |
| PLAYWRIGHT-CARD-PLAYER-50 | interaction | 正常系 | [Preserves modal focus through background notification changes widget-default](#playwright-card-player-50) |
| PLAYWRIGHT-CARD-PLAYER-51 | interaction | 正常系 | [Reveal an answer from either margin of a short front](#playwright-card-player-51) |
| PLAYWRIGHT-CARD-PLAYER-52 | render | 正常系 | [Visually distinguish enabled and disabled display options](#playwright-card-player-52) |
| PLAYWRIGHT-DECK-VIEW-01 | interaction | 正常系 | [Browses only this Deck independently of due dates](#playwright-deck-view-01) |
| PLAYWRIGHT-DECK-VIEW-02 | render | 正常系 | [Explains an empty Deck and returns to Decks](#playwright-deck-view-02) |
| PLAYWRIGHT-DECK-VIEW-03 | interaction | 正常系 | [Distinguishes unmatched filters from no cards and clears them](#playwright-deck-view-03) |
| PLAYWRIGHT-DECK-VIEW-04 | interaction | 正常系 | [Isolates browsing from study conditions and other Deck filters](#playwright-deck-view-04) |
| PLAYWRIGHT-DECK-VIEW-05 | interaction | 正常系 | [Apply the browsing filter and matching mode](#playwright-deck-view-05) |
| PLAYWRIGHT-DECK-VIEW-06 | interaction | 正常系 | [Recovers from empty and missing Deck views without saving](#playwright-deck-view-06) |
| PLAYWRIGHT-DECK-VIEW-07 | interaction | 正常系 | [Clears no-match conditions and restores both browsing pages](#playwright-deck-view-07) |
| PLAYWRIGHT-DECK-VIEW-08 | interaction | 異常系 | [Retains recovery guidance when every card is quarantined](#playwright-deck-view-08) |
| PLAYWRIGHT-DECK-VIEW-09 | interaction | 正常系 | [Browse from the first front and leave at the ends](#playwright-deck-view-09) |
| PLAYWRIGHT-DECK-VIEW-10 | interaction | 正常系 | [Browse all cards independently of study settings](#playwright-deck-view-10) |
| PLAYWRIGHT-DECK-VIEW-11 | interaction | 異常系 | [A missing deck offers recovery without any card controls](#playwright-deck-view-11) |
| PLAYWRIGHT-DECK-VIEW-12 | interaction | 正常系 | [Scrolls one long answer with touch and exits at either horizontal boundary](#playwright-deck-view-12) |
| PLAYWRIGHT-DECK-VIEW-13 | interaction | 正常系 | [Starts viewing stopped and autoplays without persisting learning data](#playwright-deck-view-13) |
| PLAYWRIGHT-DECK-VIEW-14 | interaction | 正常系 | [Browses forward and backward with the progress slider without saving](#playwright-deck-view-14) |
| PLAYWRIGHT-DECK-VIEW-15 | interaction | 正常系 | [Answer links and task status preserve the current side](#playwright-deck-view-15) |
| PLAYWRIGHT-DECK-VIEW-16 | interaction | 正常系 | [Ignore vertical keys and drags while browsing](#playwright-deck-view-16) |
| PLAYWRIGHT-DECK-VIEW-17 | interaction | 正常系 | [Help describes viewing actions and blocks background shortcuts](#playwright-deck-view-17) |
| PLAYWRIGHT-DECK-VIEW-18 | interaction | 正常系 | [Edit the card currently in view](#playwright-deck-view-18) |
| PLAYWRIGHT-DECK-VIEW-19 | interaction | 正常系 | [Do not start autoplay with a zero interval](#playwright-deck-view-19) |
| PLAYWRIGHT-DECK-VIEW-20 | interaction | 正常系 | [Pause autoplay while Help is open](#playwright-deck-view-20) |
| PLAYWRIGHT-DECK-VIEW-21 | interaction | 正常系 | [Keeps button actions and autoplay available in view mode](#playwright-deck-view-21) |
| PLAYWRIGHT-DECK-VIEW-22 | interaction | 正常系 | [Shares display preferences with Study and explains viewing actions](#playwright-deck-view-22) |
| PLAYWRIGHT-DECK-VIEW-23 | interaction | 正常系 | [Scrolls the entire front without gesture actions or accidental exit](#playwright-deck-view-23) |
| PLAYWRIGHT-DECK-VIEW-24 | interaction | 正常系 | [Exits view mode with a tap or Enter before flipping the card](#playwright-deck-view-24) |
| PLAYWRIGHT-DECK-VIEW-25 | interaction | 正常系 | [Body shortcuts preserve native toolbar and answer scrolling actions](#playwright-deck-view-25) |
| PLAYWRIGHT-DECK-VIEW-26 | interaction | 正常系 | [Read a long front from start to finish](#playwright-deck-view-26) |
| PLAYWRIGHT-DECK-VIEW-27 | interaction | 正常系 | [Preserve Space controls after revealing the back](#playwright-deck-view-27) |
| PLAYWRIGHT-CARD-PLAYER-53 | render | 異常系 | [Show mistyped math in the theme's error color](#playwright-card-player-53) |
| PLAYWRIGHT-DECK-VIEW-39 | interaction | 正常系 | [Selecting answer text with the mouse keeps the same answer](#playwright-deck-view-39) |
| PLAYWRIGHT-CARD-PLAYER-54 | interaction | 正常系 | [Follow a footnote on the front without revealing the answer](#playwright-card-player-54) |
| PLAYWRIGHT-CARD-PLAYER-55 | interaction | 正常系 | [Keep the toolbar and bottom controls apart with large text](#playwright-card-player-55) |
| PLAYWRIGHT-DECK-VIEW-38 | interaction | 正常系 | [Arrow keys scroll focused wide code, formulas and tables instead of changing the card](#playwright-deck-view-38) |

<a id="playwright-card-player-01"></a>

### PLAYWRIGHT-CARD-PLAYER-01 Reads, selects and edge-scrolls a long answer without moving cards

カテゴリ: `interaction`

区分: 正常系

Given:

- a long raw answer is open in reading mode

When:

- the answer is scrolled then dragged vertically

Then:

- the same answer remains

When:

- a text selection is dragged vertically

Then:

- the exact selection and answer remain without exiting

Given:

- text selection has been cleared

When:

- an edge receives a wheel event

Then:

- that answer scrolls without advancing

<a id="playwright-card-player-02"></a>

### PLAYWRIGHT-CARD-PLAYER-02 Reads, selects and edge-scrolls a long answer without moving cards

カテゴリ: `interaction`

区分: 正常系

Given:

- a long raw answer is open in reading mode

When:

- the answer is scrolled then dragged vertically

Then:

- the same answer remains

When:

- a text selection is dragged vertically

Then:

- the exact selection and answer remain without exiting

Given:

- text selection has been cleared

When:

- an edge receives a wheel event

Then:

- that answer scrolls without advancing

<a id="playwright-card-player-03"></a>

### PLAYWRIGHT-CARD-PLAYER-03 Separates Space playback, taps and swipe keyboard controls

カテゴリ: `interaction`

区分: 正常系

Given:

- Hello is on its front

When:

- Space starts playback

Then:

- playback is pressed while the front remains

When:

- the front is tapped

Then:

- the answer appears

When:

- the answer is tapped then b toggles swipe controls

Then:

- only swipe controls are hidden without moving or pausing

<a id="playwright-card-player-04"></a>

### PLAYWRIGHT-CARD-PLAYER-04 Keeps answer chrome and edge navigation independent

カテゴリ: `interaction`

区分: 正常系

Given:

- Second is displayed with front editing and details

When:

- Second's answer opens

Then:

- answer hides front-only editing and details

When:

- right edge is activated

Then:

- Third's front appears

When:

- Third's answer then its left edge are activated

Then:

- Second's front returns

When:

- Second's answer content is tapped

Then:

- Second flips without advancing

When:

- swipe controls are hidden through viewing settings

Then:

- the allowed answer edge still advances to Third

When:

- the next answer's left edge is activated

Then:

- it returns to Second

<a id="playwright-card-player-05"></a>

### PLAYWRIGHT-CARD-PLAYER-05 Toggles individual viewing settings and restores help

カテゴリ: `interaction`

区分: 正常系

Given:

- the Page is showing Hello

When:

- Edit link is hidden

Then:

- editing is hidden and content unchanged

When:

- Edit link is restored

Then:

- Edit card is visible

When:

- Card details is hidden

Then:

- details are absent while playback remains selected

When:

- Swipe controls is hidden

Then:

- playback alone remains

When:

- Playback controls is hidden

Then:

- Play disappears without changing the card

When:

- Card details is restored and Help hidden

Then:

- the help shortcut is absent

When:

- Help is restored and opened

Then:

- the real Viewing controls dialog opens

When:

- Escape closes the help dialog

Then:

- the dialog disappears and the same card remains visible

<a id="playwright-card-player-06"></a>

### PLAYWRIGHT-CARD-PLAYER-06 Keeps answer chrome and edge navigation independent

カテゴリ: `render`

区分: 正常系

Given:

- Second is displayed with front editing and details

When:

- Second's answer opens

Then:

- answer hides front-only editing and details

When:

- right edge is activated

Then:

- Third's front appears

When:

- Third's answer then its left edge are activated

Then:

- Second's front returns

When:

- Second's answer content is tapped

Then:

- Second flips without advancing

When:

- swipe controls are hidden through viewing settings

Then:

- the allowed answer edge still advances to Third

When:

- the next answer's left edge is activated

Then:

- it returns to Second

<a id="playwright-card-player-07"></a>

### PLAYWRIGHT-CARD-PLAYER-07 Keeps answer chrome and edge navigation independent

カテゴリ: `render`

区分: 正常系

Given:

- Second is displayed with front editing and details

When:

- Second's answer opens

Then:

- answer hides front-only editing and details

When:

- right edge is activated

Then:

- Third's front appears

When:

- Third's answer then its left edge are activated

Then:

- Second's front returns

When:

- Second's answer content is tapped

Then:

- Second flips without advancing

When:

- swipe controls are hidden through viewing settings

Then:

- the allowed answer edge still advances to Third

When:

- the next answer's left edge is activated

Then:

- it returns to Second

<a id="playwright-card-player-08"></a>

### PLAYWRIGHT-CARD-PLAYER-08 Keeps answer chrome and edge navigation independent

カテゴリ: `interaction`

区分: 正常系

Given:

- Second is displayed with front editing and details

When:

- Second's answer opens

Then:

- answer hides front-only editing and details

When:

- right edge is activated

Then:

- Third's front appears

When:

- Third's answer then its left edge are activated

Then:

- Second's front returns

When:

- Second's answer content is tapped

Then:

- Second flips without advancing

When:

- swipe controls are hidden through viewing settings

Then:

- the allowed answer edge still advances to Third

When:

- the next answer's left edge is activated

Then:

- it returns to Second

<a id="playwright-card-player-09"></a>

### PLAYWRIGHT-CARD-PLAYER-09 Reads, selects and edge-scrolls a long answer without moving cards

カテゴリ: `interaction`

区分: 正常系

Given:

- a long raw answer is open in reading mode

When:

- the answer is scrolled then dragged vertically

Then:

- the same answer remains

When:

- a text selection is dragged vertically

Then:

- the exact selection and answer remain without exiting

Given:

- text selection has been cleared

When:

- an edge receives a wheel event

Then:

- that answer scrolls without advancing

<a id="playwright-card-player-10"></a>

### PLAYWRIGHT-CARD-PLAYER-10 Toggles individual viewing settings and restores help

カテゴリ: `interaction`

区分: 正常系

Given:

- the Page is showing Hello

When:

- Edit link is hidden

Then:

- editing is hidden and content unchanged

When:

- Edit link is restored

Then:

- Edit card is visible

When:

- Card details is hidden

Then:

- details are absent while playback remains selected

When:

- Swipe controls is hidden

Then:

- playback alone remains

When:

- Playback controls is hidden

Then:

- Play disappears without changing the card

When:

- Card details is restored and Help hidden

Then:

- the help shortcut is absent

When:

- Help is restored and opened

Then:

- the real Viewing controls dialog opens

When:

- Escape closes the help dialog

Then:

- the dialog disappears and the same card remains visible

<a id="playwright-card-player-11"></a>

### PLAYWRIGHT-CARD-PLAYER-11 Toggles individual viewing settings and restores help

カテゴリ: `interaction`

区分: 正常系

Given:

- the Page is showing Hello

When:

- Edit link is hidden

Then:

- editing is hidden and content unchanged

When:

- Edit link is restored

Then:

- Edit card is visible

When:

- Card details is hidden

Then:

- details are absent while playback remains selected

When:

- Swipe controls is hidden

Then:

- playback alone remains

When:

- Playback controls is hidden

Then:

- Play disappears without changing the card

When:

- Card details is restored and Help hidden

Then:

- the help shortcut is absent

When:

- Help is restored and opened

Then:

- the real Viewing controls dialog opens

When:

- Escape closes the help dialog

Then:

- the dialog disappears and the same card remains visible

<a id="playwright-card-player-12"></a>

### PLAYWRIGHT-CARD-PLAYER-12 Preserves reading when its shortcut is hidden

カテゴリ: `interaction`

区分: 正常系

Given:

- Hello has long raw front text

When:

- View mode is enabled

Then:

- pressed mode and scrollable focused front appear

When:

- the mode shortcut is hidden through actions

Then:

- reading remains without the shortcut

<a id="playwright-card-player-13"></a>

### PLAYWRIGHT-CARD-PLAYER-13 Preserves reading when its shortcut is hidden

カテゴリ: `interaction`

区分: 正常系

Given:

- Hello has long raw front text

When:

- View mode is enabled

Then:

- pressed mode and scrollable focused front appear

When:

- the mode shortcut is hidden through actions

Then:

- reading remains without the shortcut

<a id="playwright-card-player-14"></a>

### PLAYWRIGHT-CARD-PLAYER-14 Separates Space playback, taps and swipe keyboard controls

カテゴリ: `interaction`

区分: 正常系

Given:

- Hello is on its front

When:

- Space starts playback

Then:

- playback is pressed while the front remains

When:

- the front is tapped

Then:

- the answer appears

When:

- the answer is tapped then b toggles swipe controls

Then:

- only swipe controls are hidden without moving or pausing

<a id="playwright-card-player-15"></a>

### PLAYWRIGHT-CARD-PLAYER-15 Toggles individual viewing settings and restores help

カテゴリ: `interaction`

区分: 正常系

Given:

- the Page is showing Hello

When:

- Edit link is hidden

Then:

- editing is hidden and content unchanged

When:

- Edit link is restored

Then:

- Edit card is visible

When:

- Card details is hidden

Then:

- details are absent while playback remains selected

When:

- Swipe controls is hidden

Then:

- playback alone remains

When:

- Playback controls is hidden

Then:

- Play disappears without changing the card

When:

- Card details is restored and Help hidden

Then:

- the help shortcut is absent

When:

- Help is restored and opened

Then:

- the real Viewing controls dialog opens

When:

- Escape closes the help dialog

Then:

- the dialog disappears and the same card remains visible

<a id="playwright-card-player-16"></a>

### PLAYWRIGHT-CARD-PLAYER-16 Explains unavailable playback without starting it

カテゴリ: `interaction`

区分: 正常系

Given:

- the card interval is zero

When:

- the unavailable setting is inspected and activated

Then:

- no playback starts and Hello remains

<a id="playwright-card-player-17"></a>

### PLAYWRIGHT-CARD-PLAYER-17 Show only the chosen bottom controls

カテゴリ: `render`

区分: 正常系

Given:

- shows only enabled groups: swipe-only
- shows only enabled groups: playback-only
- shows only enabled groups: no-bottom
- the prepared control visibility combination

When:

- the Page displays Hello

Then:

- only enabled bottom controls appear

<a id="playwright-card-player-18"></a>

### PLAYWRIGHT-CARD-PLAYER-18 Ignores vertical rating gestures and suppresses trailing answer clicks

カテゴリ: `interaction`

区分: 正常系

Given:

- Hello's browsing answer is open

When:

- the answer is dragged vertically by `{dy}`

Then:

- the same answer remains without FSRS rating

When:

- a horizontal answer drag includes its trailing click

Then:

- Second's front appears exactly once

<a id="playwright-card-player-19"></a>

### PLAYWRIGHT-CARD-PLAYER-19 Accepts one primary drag and rejects middle and secondary drags with hidden buttons

カテゴリ: `interaction`

区分: 正常系

Given:

- swipe buttons are hidden and Hello is on the front

When:

- a primary drag includes its trailing click

Then:

- exactly one next card appears on its front

When:

- button `{button}` drags

Then:

- the same card and position remain

<a id="playwright-card-player-20"></a>

### PLAYWRIGHT-CARD-PLAYER-20 Accepts one primary drag and rejects middle and secondary drags with hidden buttons

カテゴリ: `interaction`

区分: 正常系

Given:

- swipe buttons are hidden and Hello is on the front

When:

- a primary drag includes its trailing click

Then:

- exactly one next card appears on its front

When:

- button `{button}` drags

Then:

- the same card and position remain

<a id="playwright-card-player-21"></a>

### PLAYWRIGHT-CARD-PLAYER-21 Accepts one primary drag and rejects middle and secondary drags with hidden buttons

カテゴリ: `interaction`

区分: 正常系

Given:

- swipe buttons are hidden and Hello is on the front

When:

- a primary drag includes its trailing click

Then:

- exactly one next card appears on its front

When:

- button `{button}` drags

Then:

- the same card and position remain

<a id="playwright-card-player-22"></a>

### PLAYWRIGHT-CARD-PLAYER-22 Ignores vertical rating gestures and suppresses trailing answer clicks

カテゴリ: `interaction`

区分: 正常系

Given:

- Hello's browsing answer is open

When:

- the answer is dragged vertically by `{dy}`

Then:

- the same answer remains without FSRS rating

When:

- a horizontal answer drag includes its trailing click

Then:

- Second's front appears exactly once

<a id="playwright-card-player-23"></a>

### PLAYWRIGHT-CARD-PLAYER-23 Distinguishes unstudied cards from numeric FSRS difficulty

カテゴリ: `render`

区分: 正常系

Given:

- an unstudied and a reviewed card

When:

- the reviewed card is selected

Then:

- numeric FSRS replaces unstudied copy on Second

<a id="playwright-card-player-24"></a>

### PLAYWRIGHT-CARD-PLAYER-24 Center the front across display options and safe areas

カテゴリ: `render`

区分: 正常系

Given:

- centers the front with default
- centers the front with swipe-hidden
- centers the front with playback-hidden
- centers the front with details-hidden
- centers the front with controls-hidden
- centers the front with playback-unavailable
- centers the front with mobile
- centers the front with safe-area
- centers the front with deck-view
- prepared player and viewport

When:

- render the front and safe area

Then:

- the prompt remains centered

<a id="playwright-card-player-25"></a>

### PLAYWRIGHT-CARD-PLAYER-25 Uses application colors for dark mathematical answers

カテゴリ: `render`

区分: 正常系

Given:

- a dark mathematical answer

When:

- inspect rendered markdown colors

Then:

- foreground and border use the application theme

<a id="playwright-card-player-26"></a>

### PLAYWRIGHT-CARD-PLAYER-26 Keeps narrow actions below the back shortcut and inside the viewport

カテゴリ: `interaction`

区分: 正常系

Given:

- a 320px player

When:

- open card actions

Then:

- actions fit without covering card metadata

<a id="playwright-card-player-27"></a>

### PLAYWRIGHT-CARD-PLAYER-27 Keep reading scrolls separate from card navigation

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps long reading content clear of controls view-mode
- keeps long reading content clear of controls reading-mobile
- keeps long reading content clear of controls reading-desktop
- keeps long reading content clear of controls reading-math
- scrollable reading front

When:

- read the end of the front

Then:

- text and controls do not overlap and explicit mode toggle works

Given:

- ignores four touch directions and mouse drag while reading
- reading front and explicit direction control

When:

- drag the reading surface

Then:

- only an explicit direction click requests an action

<a id="playwright-card-player-28"></a>

### PLAYWRIGHT-CARD-PLAYER-28 Keeps selected text in reading mode

カテゴリ: `interaction`

区分: 正常系

Given:

- readable front text

When:

- select the text then click it

Then:

- selection keeps the mode and a later unselected tap requests exit

<a id="playwright-card-player-29"></a>

### PLAYWRIGHT-CARD-PLAYER-29 Distinguishes Space from explicit reading text tap

カテゴリ: `interaction`

区分: 正常系

Given:

- focused reading region

When:

- press Space

Then:

- Space does not exit and a text tap does

<a id="playwright-card-player-30"></a>

### PLAYWRIGHT-CARD-PLAYER-30 Preserves permitted answer click and horizontal swipe

カテゴリ: `interaction`

区分: 正常系

Given:

- answer with explicitly enabled horizontal gestures

When:

- tap then swipe answer left

Then:

- each permitted callback runs exactly once

<a id="playwright-card-player-31"></a>

### PLAYWRIGHT-CARD-PLAYER-31 Toggle the edit action

カテゴリ: `interaction`

区分: 正常系

Given:

- toggles the edit shortcut at width 1280
- toggles the edit shortcut at width 320
- toggles the edit shortcut at width 375
- visible edit shortcut

When:

- open actions and hide the edit link

Then:

- escape restores focus and a second toggle restores edit

<a id="playwright-card-player-32"></a>

### PLAYWRIGHT-CARD-PLAYER-32 Omits edit settings when there is no edit operation

カテゴリ: `render`

区分: 正常系

Given:

- a player without edit operation

When:

- open actions

Then:

- no edit link setting exists

<a id="playwright-card-player-33"></a>

### PLAYWRIGHT-CARD-PLAYER-33 Keep the answer clear of front controls

カテゴリ: `render`

区分: 正常系

Given:

- hides front chrome on the answer at 1280
- hides front chrome on the answer at 375
- a long answer with an edit shortcut

When:

- focus the answer

Then:

- the answer is focusable with the dock and without front chrome

Given:

- preserves long answer layout for long-answer
- preserves long answer layout for long-answer-mobile
- preserves long answer layout for deck-view-answer
- long answer

When:

- inspect answer layout

Then:

- answer scrolls above the dock without the toolbar

<a id="playwright-card-player-34"></a>

### PLAYWRIGHT-CARD-PLAYER-34 Forwards overlay wheel input and clicks only the requested edge

カテゴリ: `interaction`

区分: 正常系

Given:

- long answer and horizontal overlays

When:

- wheel over the left overlay

Then:

- text scrolls while the overlay stays fixed

<a id="playwright-card-player-35"></a>

### PLAYWRIGHT-CARD-PLAYER-35 Requests every toolbar action and restores focus

カテゴリ: `interaction`

区分: 正常系

Given:

- toolbar with all controls

When:

- open actions and request display toggles

Then:

- callbacks match the requested actions

<a id="playwright-card-player-36"></a>

### PLAYWRIGHT-CARD-PLAYER-36 Retain a way to reopen Help

カテゴリ: `interaction`

区分: 正常系

Given:

- toggles Help button visibility and restores it
- toggles View mode visibility and restores it
- toggles Card details visibility and restores it
- visible display control

When:

- hide and restore its display

Then:

- only the corresponding callback ran twice

<a id="playwright-card-player-37"></a>

### PLAYWRIGHT-CARD-PLAYER-37 Reflects a reading mode change

カテゴリ: `interaction`

区分: 正常系

Given:

- reading mode off

When:

- enter reading mode

Then:

- pressed state and description reflect the change

<a id="playwright-card-player-38"></a>

### PLAYWRIGHT-CARD-PLAYER-38 Hides the reading shortcut without changing reading mode

カテゴリ: `interaction`

区分: 正常系

Given:

- active reading mode

When:

- change shortcut visibility

Then:

- the reading state remains active

<a id="playwright-card-player-39"></a>

### PLAYWRIGHT-CARD-PLAYER-39 Preserve shortcut visibility combinations

カテゴリ: `interaction`

区分: 正常系

Given:

- preserves shortcut combination true/true/true
- preserves shortcut combination false/true/true
- preserves shortcut combination true/true/false
- preserves shortcut combination false/true/false
- preserves shortcut combination true/false/true
- preserves shortcut combination false/false/false
- fixed shortcut visibility

When:

- open the action menu and request each shortcut setting

Then:

- each callback runs once and menu focus returns

<a id="playwright-card-player-40"></a>

### PLAYWRIGHT-CARD-PLAYER-40 Toggle all card details together

カテゴリ: `interaction`

区分: 正常系

Given:

- toggles Help button visibility and restores it
- toggles View mode visibility and restores it
- toggles Card details visibility and restores it
- visible display control

When:

- hide and restore its display

Then:

- only the corresponding callback ran twice

<a id="playwright-card-player-41"></a>

### PLAYWRIGHT-CARD-PLAYER-41 Explains unavailable playback without requesting it

カテゴリ: `interaction`

区分: 正常系

Given:

- unavailable playback and hidden controls

When:

- focus and click unavailable playback

Then:

- no playback callback runs

<a id="playwright-card-player-42"></a>

### PLAYWRIGHT-CARD-PLAYER-42 Display the selected bottom actions

カテゴリ: `render`

区分: 正常系

Given:

- displays playback-only
- displays swipe-only
- displays controls-hidden
- independent bottom control visibility

When:

- inspect rendered controls

Then:

- only selected control groups exist

<a id="playwright-card-player-43"></a>

### PLAYWRIGHT-CARD-PLAYER-43 Ignores forbidden answer swipes and suppresses trailing click

カテゴリ: `interaction`

区分: 正常系

Given:

- answer with horizontal gestures disabled

When:

- swipe left and up, then drag with the mouse

Then:

- no direction or answer-click action is requested

<a id="playwright-card-player-44"></a>

### PLAYWRIGHT-CARD-PLAYER-44 Swipes the front when direction buttons are hidden

カテゴリ: `interaction`

区分: 正常系

Given:

- hidden direction controls

When:

- swipe the front up

Then:

- the direction action runs once

<a id="playwright-card-player-45"></a>

### PLAYWRIGHT-CARD-PLAYER-45 Ignores secondary buttons and suppresses primary trailing click

カテゴリ: `interaction`

区分: 正常系

Given:

- front with mouse gestures

When:

- drag with middle and right buttons

Then:

- only a later primary drag requests a swipe

<a id="playwright-card-player-46"></a>

### PLAYWRIGHT-CARD-PLAYER-46 Ignores secondary buttons and suppresses primary trailing click

カテゴリ: `interaction`

区分: 正常系

Given:

- front with mouse gestures

When:

- drag with middle and right buttons

Then:

- only a later primary drag requests a swipe

<a id="playwright-card-player-47"></a>

### PLAYWRIGHT-CARD-PLAYER-47 Ignores forbidden answer swipes and suppresses trailing click

カテゴリ: `interaction`

区分: 正常系

Given:

- answer with horizontal gestures disabled

When:

- swipe left and up, then drag with the mouse

Then:

- no direction or answer-click action is requested

<a id="playwright-card-player-48"></a>

### PLAYWRIGHT-CARD-PLAYER-48 Distinguish unrated cards from FSRS difficulty

カテゴリ: `render`

区分: 正常系

Given:

- displays supplied study metadata default
- displays supplied study metadata rated
- unstudied or rated card

When:

- inspect metadata

Then:

- unstudied and difficulty are distinct

<a id="playwright-card-player-49"></a>

### PLAYWRIGHT-CARD-PLAYER-49 Contains help focus and returns it on Escape widget-default

カテゴリ: `interaction`

区分: 正常系

Given:

- help is closed and a Good action is configured

When:

- open help

Then:

- named and described modal traps focus and restores its trigger

<a id="playwright-card-player-50"></a>

### PLAYWRIGHT-CARD-PLAYER-50 Preserves modal focus through background notification changes widget-default

カテゴリ: `interaction`

区分: 正常系

Given:

- a persistent dismissible notification

When:

- open help and dismiss notification from the external boundary

Then:

- focus stays inside help and notification interaction returns after close

<a id="playwright-card-player-51"></a>

### PLAYWRIGHT-CARD-PLAYER-51 Reveal an answer from either margin of a short front

カテゴリ: `interaction`

区分: 正常系

Given:

- flips a short front from the blank card area in view
- flips a short front from the blank card area in study
- A deck whose first card front is short, at 390x844
- The front is open outside view mode

When:

- Tap the blank card area `{side}` the front

Then:

- The card flips to its answer

<a id="playwright-card-player-52"></a>

### PLAYWRIGHT-CARD-PLAYER-52 Visually distinguish enabled and disabled display options

カテゴリ: `render`

区分: 正常系

Given:

- tells on card actions from off ones with dark false
- tells on card actions from off ones with dark true
- open card actions with Swipe controls on and Card details off

When:

- move the pointer away from the toolbar

Then:

- the on toggle has its own icon color and a fill at 3:1 or more

<a id="playwright-deck-view-01"></a>

### PLAYWRIGHT-DECK-VIEW-01 Browses only this Deck independently of due dates

カテゴリ: `interaction`

区分: 正常系

Given:

- an unstudied card, a future review card and another Deck's card

When:

- Hello's front is opened

Then:

- Hello's answer appears

When:

- the answer is flipped and Next is selected

Then:

- the future card is second of two and excludes the other Deck

When:

- Second is flipped

Then:

- its own answer appears

<a id="playwright-deck-view-02"></a>

### PLAYWRIGHT-DECK-VIEW-02 Explains an empty Deck and returns to Decks

カテゴリ: `render`

区分: 正常系

Given:

- no cards in the viewed Deck

When:

- Deck View renders

Then:

- empty copy appears without a card or a loading icon

When:

- Back to deck list is chosen

Then:

- the Deck list opens

<a id="playwright-deck-view-03"></a>

### PLAYWRIGHT-DECK-VIEW-03 Distinguishes unmatched filters from no cards and clears them

カテゴリ: `interaction`

区分: 正常系

Given:

- a Deck has cards but none match missing

When:

- Deck View renders

Then:

- the unmatched explanation and return action appear without a loading icon

When:

- Clear filters is chosen

Then:

- viewing starts at the first of all five cards

When:

- the Card List of the same Deck opens

Then:

- it shows all five cards without the filter

<a id="playwright-deck-view-04"></a>

### PLAYWRIGHT-DECK-VIEW-04 Isolates browsing from study conditions and other Deck filters

カテゴリ: `interaction`

区分: 正常系

Given:

- the first Deck has All filters and another has no browsing filter

When:

- another Deck's list and filters open

Then:

- Any with no checked tags is independent

When:

- that Deck View opens

Then:

- its future card remains available without data changes

When:

- the original Deck is revisited

Then:

- its own All filter still applies

When:

- the original filters are reopened

Then:

- the original All selection remains

<a id="playwright-deck-view-05"></a>

### PLAYWRIGHT-DECK-VIEW-05 Apply the browsing filter and matching mode

カテゴリ: `interaction`

区分: 正常系

Given:

- applies target Any consistently to both browsing pages
- applies alpha+beta All consistently to both browsing pages
- applies alpha+beta Any consistently to both browsing pages
- due, future, unstudied and study-excluded cards are available

When:

- the scenario tags and matching mode are selected

Then:

- the list contains exactly the matching cards

When:

- the real router opens Deck View

Then:

- the same cards are viewed without other Entity changes

<a id="playwright-deck-view-06"></a>

### PLAYWRIGHT-DECK-VIEW-06 Recovers from empty and missing Deck views without saving

カテゴリ: `interaction`

区分: 正常系

Given:

- An empty deck view with no browsing controls

When:

- Return from the empty deck view

Then:

- The deck list opens

When:

- Open a missing deck view route

Then:

- Missing-deck guidance replaces browsing controls

When:

- Choose Go home

Then:

- Home opens without submitting any changes

<a id="playwright-deck-view-07"></a>

### PLAYWRIGHT-DECK-VIEW-07 Clears no-match conditions and restores both browsing pages

カテゴリ: `interaction`

区分: 正常系

Given:

- two unavailable tags with All match no cards

When:

- the filters are opened and Clear is selected

Then:

- Any with no tags displays every Card

When:

- the cleared Deck View opens

Then:

- all four cards are viewable without unrelated data changes

<a id="playwright-deck-view-08"></a>

### PLAYWRIGHT-DECK-VIEW-08 Retains recovery guidance when every card is quarantined

カテゴリ: `interaction`

区分: 異常系

Given:

- a deck whose two incoming card records are invalid

When:

- open the deck view

Then:

- the empty view retains the warning and offers no next card

When:

- reload then return to the deck list

Then:

- the deck remains available with its warning

<a id="playwright-deck-view-09"></a>

### PLAYWRIGHT-DECK-VIEW-09 Browse from the first front and leave at the ends

カテゴリ: `interaction`

区分: 正常系

Given:

- browses remote Cards without changing learning data or preferences
- A remote deck with active study data and configured viewing preferences

When:

- Choose View from the deck actions

Then:

- The first card opens with browsing controls and progress

When:

- Try non-primary drags, vertical gestures and vertical arrow keys

Then:

- Unsupported navigation leaves the first card front unchanged

When:

- Click the first card front

Then:

- Its answer is revealed

When:

- Click the first card answer

Then:

- The same card front returns

When:

- Swipe the first card front right

Then:

- The second card front appears

When:

- Reveal the second answer and swipe it left

Then:

- The first card front returns

When:

- Reveal the first answer and swipe it right

Then:

- The second card front appears

When:

- Swipe the second card front left

Then:

- The first card front returns

When:

- Press ArrowRight from the first card

Then:

- The second card front appears

When:

- Press ArrowRight from the second card

Then:

- The third card front appears

When:

- Reveal the third answer and press ArrowLeft

Then:

- The second card front appears

When:

- Choose Next card

Then:

- The third card front appears

When:

- Choose Previous card

Then:

- The second card front appears

When:

- Reveal the second answer and press ArrowRight

Then:

- The third card front appears

When:

- Navigate forward past the final card

Then:

- Viewing returns to the deck list

When:

- Reopen View mode

Then:

- Viewing restarts at the first card

When:

- Navigate backward before the first card

Then:

- Viewing exits without changing held learning data or preferences

Given:

- resets local-only viewing position on reload and reentry without saving
- An anonymous deck with an active study session and View mode open

When:

- Reveal the first card answer

Then:

- The first answer is shown

When:

- Navigate to the next card

Then:

- The second card front appears

When:

- Reveal the second card answer

Then:

- The second answer is shown

When:

- Reload View mode

Then:

- Viewing resets to the first card front

When:

- Choose Next card

Then:

- The second card front appears

When:

- Return to the deck list

Then:

- The deck list opens

When:

- Reenter View mode

Then:

- Viewing restarts at the first card

When:

- Navigate backward before the first card

Then:

- Viewing exits to the deck list

When:

- Reenter View mode and advance once

Then:

- The second card front appears

When:

- Advance past the final card

Then:

- Viewing exits without changing held data

When:

- Continue the original study session

Then:

- Study position and every saved card field remain unchanged

<a id="playwright-deck-view-10"></a>

### PLAYWRIGHT-DECK-VIEW-10 Browse all cards independently of study settings

カテゴリ: `interaction`

区分: 正常系

Given:

- isolates browsing from study conditions and other Deck filters
- the first Deck has All filters and another has no browsing filter

When:

- another Deck's list and filters open

Then:

- Any with no checked tags is independent

When:

- that Deck View opens

Then:

- its future card remains available without data changes

When:

- the original Deck is revisited

Then:

- its own All filter still applies

When:

- the original filters are reopened

Then:

- the original All selection remains

Given:

- browses mixed review states without study filtering
- browses future-only without study filtering
- study interval, shuffle and one-card limit are enabled

When:

- the unfiltered browsing list opens its filter controls

Then:

- Any and zero checked tags apply independently of study

When:

- Deck View is opened

Then:

- all of the Deck's cards remain viewable without changing data

Given:

- views all cards in standard order independently of study conditions
- A deck with saved study conditions and shuffled study enabled

When:

- Open the deck in View mode

Then:

- The next card and progress follow standard browsing order

When:

- Advance to the next browsing card

Then:

- Browsing exits after every card without changing held data

Given:

- includes future reviews in read-only viewing
- View mode starts with a due card in a review-scheduled deck

When:

- Advance to the future review card

Then:

- Future reviews remain available for browsing

When:

- Reveal the future card answer

Then:

- Its saved back text is shown

When:

- Close the answer and advance to the unscheduled card

Then:

- The unscheduled card front appears

When:

- Advance beyond the final card

Then:

- Viewing exits without changing held data

<a id="playwright-deck-view-11"></a>

### PLAYWRIGHT-DECK-VIEW-11 A missing deck offers recovery without any card controls

カテゴリ: `interaction`

区分: 異常系

Given:

- a URL identifying an unavailable deck

When:

- the missing-deck screen is read

Then:

- card controls are absent and returning home preserves other data

<a id="playwright-deck-view-12"></a>

### PLAYWRIGHT-DECK-VIEW-12 Scrolls one long answer with touch and exits at either horizontal boundary

カテゴリ: `interaction`

区分: 正常系

Given:

- A single-card deck in a narrow viewport

When:

- Open View mode

Then:

- The card front and one-card progress are shown

When:

- Tap the card front

Then:

- Its answer overflows the visible answer region

When:

- Scroll the answer with the mouse wheel

Then:

- The answer scroll position increases

When:

- Reset scrolling and drag the answer upward by touch

Then:

- Touch scrolling reaches the long answer content

When:

- Swipe left past the beginning of the single-card deck

Then:

- Viewing exits to the deck list

When:

- Reenter View mode

Then:

- The card front is restored

When:

- Swipe right past the end of the single-card deck

Then:

- Viewing exits without submitting changes

<a id="playwright-deck-view-13"></a>

### PLAYWRIGHT-DECK-VIEW-13 Starts viewing stopped and autoplays without persisting learning data

カテゴリ: `interaction`

区分: 正常系

Given:

- View mode starts stopped despite enabled autoplay preferences

When:

- Start autoplay and keep Viewing Help open across intervals

Then:

- Help prevents browsing from advancing

When:

- Let one autoplay interval pass after help closes

Then:

- The second card front appears

When:

- Pause autoplay and let further intervals pass

Then:

- Viewing stays on the second card

When:

- Resume autoplay for one interval

Then:

- The third card front appears

When:

- Let another interval pass beyond the last card

Then:

- Viewing exits to the deck list

When:

- Reopen View mode and let time pass

Then:

- Viewing starts stopped at the first card without submitting changes

<a id="playwright-deck-view-14"></a>

### PLAYWRIGHT-DECK-VIEW-14 Browses forward and backward with the progress slider without saving

カテゴリ: `interaction`

区分: 正常系

Given:

- An anonymous deck with Study and View mode at their initial positions

When:

- Move the viewing slider to End

Then:

- The last card and its progress are shown

When:

- Move the viewing slider left

Then:

- The first card and its progress return

When:

- Reveal the card answer

Then:

- Answer reading keeps the progress and hides the back control

When:

- Navigate right from the answer

Then:

- The second card front appears

When:

- Return home and reopen View mode

Then:

- Viewing resets without changing held data

When:

- Continue the original study session

Then:

- Study position and all card fields are unchanged

<a id="playwright-deck-view-15"></a>

### PLAYWRIGHT-DECK-VIEW-15 Answer links and task status preserve the current side

カテゴリ: `interaction`

区分: 正常系

Given:

- a card answer containing a reference link and a task checkbox

When:

- the answer's reference link is activated

Then:

- the link fragment changes and the answer remains open

<a id="playwright-deck-view-16"></a>

### PLAYWRIGHT-DECK-VIEW-16 Ignore vertical keys and drags while browsing

カテゴリ: `interaction`

区分: 正常系

Given:

- vertical arrows and gestures do not rate or move the front
- vertical arrows and gestures do not rate or move the answer
- Deck View with study direction assignments still enabled

When:

- vertical keys and drag gestures are performed

Then:

- card side, position and learning data remain unchanged

<a id="playwright-deck-view-17"></a>

### PLAYWRIGHT-DECK-VIEW-17 Help describes viewing actions and blocks background shortcuts

カテゴリ: `interaction`

区分: 正常系

Given:

- the first card is open in Deck View

When:

- Help opens and background navigation shortcuts are pressed

Then:

- viewing guidance stays open and describes Back without a study session

When:

- Help is dismissed with Escape

Then:

- the Help trigger regains focus and the card and preferences are unchanged

<a id="playwright-deck-view-18"></a>

### PLAYWRIGHT-DECK-VIEW-18 Edit the card currently in view

カテゴリ: `interaction`

区分: 正常系

Given:

- the current edit link is keyboard accessible on a narrow en screen
- the current edit link is keyboard accessible on a narrow ja screen
- Deck View on a narrow screen in the selected language

When:

- the edit link is focused and activated

Then:

- the currently viewed card editor opens

<a id="playwright-deck-view-19"></a>

### PLAYWRIGHT-DECK-VIEW-19 Do not start autoplay with a zero interval

カテゴリ: `interaction`

区分: 正常系

Given:

- zero-interval viewing never auto-advances for anonymous
- zero-interval viewing never auto-advances for linked
- viewing with a zero card interval

When:

- time passes and Help is opened

Then:

- the original card remains and Help explains unavailable playback

<a id="playwright-deck-view-20"></a>

### PLAYWRIGHT-DECK-VIEW-20 Pause autoplay while Help is open

カテゴリ: `interaction`

区分: 正常系

Given:

- Help suspends automatic viewing and resumes the interval for anonymous
- Help suspends automatic viewing and resumes the interval for linked
- positive-interval viewing is playing

When:

- Help remains open longer than the interval

Then:

- the original card is retained under the modal

When:

- Help closes and one full interval elapses

Then:

- the next card appears with playback still selected

<a id="playwright-deck-view-21"></a>

### PLAYWRIGHT-DECK-VIEW-21 Keeps button actions and autoplay available in view mode

カテゴリ: `interaction`

区分: 正常系

Given:

- A deck with reading mode enabled and a positive autoplay interval

When:

- Activate the next-card or rating button

Then:

- The next readable card starts at its top

When:

- Start autoplay while reading

Then:

- Autoplay advances to the following readable card

When:

- Pause autoplay

Then:

- Reading mode remains enabled with only the expected study progress change

<a id="playwright-deck-view-22"></a>

### PLAYWRIGHT-DECK-VIEW-22 Shares display preferences with Study and explains viewing actions

カテゴリ: `interaction`

区分: 正常系

Given:

- View mode exposes the first card edit link and saved display preferences

When:

- Navigate to the second card

Then:

- The edit link targets the current card

When:

- Activate that edit link with Enter

Then:

- The selected card editor opens

When:

- Navigate back to View mode

Then:

- Viewing restarts at the first card

When:

- Reveal the card answer

Then:

- The edit link is hidden while the answer is open

When:

- Close the answer and open Viewing Help

Then:

- Help describes previous-card navigation and unsupported actions

When:

- Try navigation inside help and dismiss it with Escape

Then:

- Viewing stays on the same card and help-trigger focus returns

When:

- Open card display actions
- Disable the current display control

Then:

- The current display control reports its disabled state

When:

- Close card display actions

Then:

- The edit link is hidden

When:

- Reload View mode

Then:

- Hidden controls persist without changing learning data

When:

- Reenable the View mode edit link

Then:

- The edit link becomes visible

When:

- Leave View mode and continue Study

Then:

- Study shares the hidden-help preference

When:

- Open Study display actions

Then:

- Shared controls stay disabled while the View-only edit link is absent

<a id="playwright-deck-view-23"></a>

### PLAYWRIGHT-DECK-VIEW-23 Scrolls the entire front without gesture actions or accidental exit

カテゴリ: `interaction`

区分: 正常系

Given:

- A long card front open in reading mode on a narrow viewport

When:

- Scroll and select the entire front with wheel, touch and keyboard

Then:

- Reading preserves the route, visible content and saved progress

<a id="playwright-deck-view-24"></a>

### PLAYWRIGHT-DECK-VIEW-24 Exits view mode with a tap or Enter before flipping the card

カテゴリ: `interaction`

区分: 正常系

Given:

- A card front open in reading mode

When:

- Tap the readable card front

Then:

- Reading mode exits without revealing the answer

When:

- Reenter reading mode and hold Enter through a repeated keydown

Then:

- Enter exits reading mode without accidentally flipping the card

When:

- Press Enter again outside reading mode

Then:

- The card answer is revealed

When:

- Click the revealed answer

Then:

- The answer closes

<a id="playwright-deck-view-25"></a>

### PLAYWRIGHT-DECK-VIEW-25 Body shortcuts preserve native toolbar and answer scrolling actions

カテゴリ: `interaction`

区分: 正常系

Given:

- Deck View with playback and a long answer

When:

- the body receives Enter, Space and b

Then:

- the answer is open and playback is selected

When:

- the focused answer scroll area receives Space

Then:

- Space scrolls the answer without pausing playback or flipping it

When:

- the playback progress input receives its standard arrow key

Then:

- the next card appears through the range input without an extra flip

<a id="playwright-deck-view-26"></a>

### PLAYWRIGHT-DECK-VIEW-26 Read a long front from start to finish

カテゴリ: `interaction`

区分: 正常系

Given:

- reads a long front from its first line to its last at 390x844
- reads a long front from its first line to its last at 1280x800
- A card front taller than the screen, with view mode off and card details and controls on

When:

- Open the front

Then:

- The front opens outside view mode with its first line below the toolbar and card details

When:

- Scroll the front to its end with the wheel

Then:

- The last line shows above the controls

<a id="playwright-deck-view-27"></a>

### PLAYWRIGHT-DECK-VIEW-27 Preserve Space controls after revealing the back

カテゴリ: `interaction`

区分: 正常系

Given:

- toggles autoplay with Space after Enter reveals the answer in view
- toggles autoplay with Space after tap reveals the answer in view
- Playback is stopped and `{reveal}` reveals the first answer

When:

- Press Space

Then:

- Autoplay starts without recording an answer

<a id="playwright-card-player-53"></a>

### PLAYWRIGHT-CARD-PLAYER-53 Show mistyped math in the theme's error color

カテゴリ: `render`

区分: 異常系

Given:

- shows mistyped math in the light error color
- shows mistyped math in the dark error color
- an answer with two unfinished formulas, one in a table, and an unknown command

When:

- the answer is displayed

Then:

- each mistake uses the theme's error color

<a id="playwright-deck-view-39"></a>

### PLAYWRIGHT-DECK-VIEW-39 Selecting answer text with the mouse keeps the same answer

カテゴリ: `interaction`

区分: 正常系

Given:

- the first of two cards shows a highlighted code answer

When:

- the mouse drags left to right across `{size}` of the code

Then:

- those letters stay selected on the same answer

When:

- unselected code is clicked

Then:

- the selection is gone and the same card's front returns

<a id="playwright-card-player-54"></a>

### PLAYWRIGHT-CARD-PLAYER-54 Follow a footnote on the front without revealing the answer

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps a front open when its footnote links are followed in view
- keeps a front open when its footnote links are followed in study
- The first card's math front with a footnote is open outside view mode

When:

- Follow the footnote reference with `{input}`

Then:

- The address points to the footnote on the same front

When:

- Follow the link back to the reference with `{input}`

Then:

- The address points to the reference on the same front

When:

- Click the ordinary text of the front

Then:

- The answer of the same card appears without a rating

<a id="playwright-card-player-55"></a>

### PLAYWRIGHT-CARD-PLAYER-55 Keep the toolbar and bottom controls apart with large text

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps the toolbar and bottom controls apart at 175% text on a 390x844 screen
- keeps the toolbar and bottom controls apart at 200% text on a 390x844 screen
- keeps the toolbar and bottom controls apart at 150% text on a 320x568 screen
- keeps the toolbar and bottom controls apart at 200% text on a 320x568 screen
- the front of a card is open in Deck View with every shortcut shown

When:

- the text size is raised

Then:

- the controls stay on screen, at least 44px wide, without overlapping

When:

- the card actions are opened

Then:

- the shortcuts, the actions and the bottom buttons do not overlap either

When:

- the card actions are closed and Back to deck list is pressed

Then:

- the Deck list opens

<a id="playwright-deck-view-38"></a>

### PLAYWRIGHT-DECK-VIEW-38 Arrow keys scroll focused wide code, formulas and tables instead of changing the card

カテゴリ: `interaction`

区分: 正常系

Given:

- arrow keys scroll a focused wide code block instead of changing the card
- arrow keys scroll a focused wide formula instead of changing the card
- arrow keys scroll a focused wide table instead of changing the card
- the first of two cards shows an answer wider than a 390x844 screen

When:

- the wide content is focused with Tab and ArrowRight is pressed

Then:

- the content scrolls right and keeps focus on the same answer

When:

- ArrowLeft is pressed on the scrolled content

Then:

- the content scrolls back without leaving the answer

When:

- the answer outside the wide content receives ArrowRight

Then:

- the next card's front appears
