# Settings Playwright Integration テスト仕様書

## 目的

Check preference editing, persistence and application to later study sessions. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-SETTINGS-01 | render | 正常系 | [System language follows the Japanese browser](#playwright-settings-01) |
| PLAYWRIGHT-SETTINGS-02 | interaction | 正常系 | [Playback can toggle in both directions](#playwright-settings-02) |
| PLAYWRIGHT-SETTINGS-03 | interaction | 正常系 | [Swipe visibility changes independently](#playwright-settings-03) |
| PLAYWRIGHT-SETTINGS-04 | render | 正常系 | [Settings owns preferences rather than account operations](#playwright-settings-04) |
| PLAYWRIGHT-SETTINGS-05 | interaction | 正常系 | [Edited values update the actual Page](#playwright-settings-05) |
| PLAYWRIGHT-SETTINGS-06 | render | 正常系 | [Review guidance and version metadata](#playwright-settings-06) |
| PLAYWRIGHT-SETTINGS-07 | render | 正常系 | [Headings, labels and explanations remain associated](#playwright-settings-07) |
| PLAYWRIGHT-SETTINGS-08 | render | 正常系 | [Japanese labels and spoken values](#playwright-settings-08) |
| PLAYWRIGHT-SETTINGS-09 | interaction | 正常系 | [Explain a zero card limit as all matches](#playwright-settings-09) |
| PLAYWRIGHT-SETTINGS-10 | interaction | 正常系 | [Explain autoplay interval boundaries](#playwright-settings-10) |
| PLAYWRIGHT-SETTINGS-11 | interaction | 正常系 | [Home shortcut](#playwright-settings-11) |
| PLAYWRIGHT-SETTINGS-12 | interaction | 正常系 | [Navigate Advanced by keyboard with and without a commit link](#playwright-settings-12) |
| PLAYWRIGHT-SETTINGS-13 | interaction | 正常系 | [Switching the palette preserves all study settings](#playwright-settings-13) |
| PLAYWRIGHT-SETTINGS-14 | interaction | 正常系 | [Apply language selection to the screen and document](#playwright-settings-14) |
| PLAYWRIGHT-SETTINGS-15 | interaction | 正常系 | [Carry study options into the next session without changing existing progress](#playwright-settings-15) |
| PLAYWRIGHT-SETTINGS-16 | interaction | 正常系 | [Preserve other preferences at both keyboard slider limits](#playwright-settings-16) |
| PLAYWRIGHT-SETTINGS-17 | interaction | 正常系 | [Migrate only the former default swipe assignments](#playwright-settings-17) |
| PLAYWRIGHT-SETTINGS-18 | interaction | 正常系 | [Scroll only the application shell](#playwright-settings-18) |
| PLAYWRIGHT-SETTINGS-19 | render | 正常系 | [Distinguish fields, sliders and switches from their surroundings](#playwright-settings-19) |
| PLAYWRIGHT-SETTINGS-20 | interaction | 正常系 | [Hides or keeps the answer on the next card as last chosen](#playwright-settings-20) |
| PLAYWRIGHT-SETTINGS-21 | interaction | 正常系 | [Settings changed in two open tabs are all kept](#playwright-settings-21) |
| PLAYWRIGHT-SETTINGS-22 | interaction | 正常系 | [Keep every focused control below the fixed header](#playwright-settings-22) |
| PLAYWRIGHT-SETTINGS-23 | interaction | 正常系 | [Keep a slider value while scrolling from it with a finger](#playwright-settings-23) |

<a id="playwright-settings-01"></a>

### PLAYWRIGHT-SETTINGS-01 System language follows the Japanese browser

カテゴリ: `render`

区分: 正常系

Given:

- system language and Japanese browser locale

When:

- Display the settings view.

Then:

- Japanese copy keeps System selected

<a id="playwright-settings-02"></a>

### PLAYWRIGHT-SETTINGS-02 Playback can toggle in both directions

カテゴリ: `interaction`

区分: 正常系

Given:

- playback controls are enabled

When:

- playback is disabled

Then:

- playback is unchecked

When:

- playback is enabled again

Then:

- playback is checked

<a id="playwright-settings-03"></a>

### PLAYWRIGHT-SETTINGS-03 Swipe visibility changes independently

カテゴリ: `interaction`

区分: 正常系

Given:

- swipe, playback and details are enabled

When:

- swipe visibility is disabled

Then:

- playback and details remain enabled

<a id="playwright-settings-04"></a>

### PLAYWRIGHT-SETTINGS-04 Settings owns preferences rather than account operations

カテゴリ: `render`

区分: 正常系

Given:

- Settings

When:

- Display the settings view.

Then:

- sections and automatic-save guidance are visible without account fields

<a id="playwright-settings-05"></a>

### PLAYWRIGHT-SETTINGS-05 Edited values update the actual Page

カテゴリ: `interaction`

区分: 正常系

Given:

- the settings fixture

When:

- Japanese is selected

Then:

- language is applied
- the card details explanation names FSRS difficulty and the last review

When:

- `{name}` is disabled

Then:

- its current input reflects the change

When:

- back-text swipe overlays are enabled and maximum cards becomes 31

Then:

- overlay explanation and localized value are available

<a id="playwright-settings-06"></a>

### PLAYWRIGHT-SETTINGS-06 Review guidance and version metadata

カテゴリ: `render`

区分: 正常系

Given:

- Settings with review scheduling enabled

Then:

- review and interval are explained

When:

- Advanced is opened

Then:

- build version and commit are available

<a id="playwright-settings-07"></a>

### PLAYWRIGHT-SETTINGS-07 Headings, labels and explanations remain associated

カテゴリ: `render`

区分: 正常系

Given:

- Settings

When:

- Display the settings view.

Then:

- each section owns its heading and hidden icons

<a id="playwright-settings-08"></a>

### PLAYWRIGHT-SETTINGS-08 Japanese labels and spoken values

カテゴリ: `render`

区分: 正常系

Given:

- Japanese Settings

When:

- Display the settings view.

Then:

- controls have Japanese names and units

<a id="playwright-settings-09"></a>

### PLAYWRIGHT-SETTINGS-09 Explain a zero card limit as all matches

カテゴリ: `interaction`

区分: 正常系

Given:

- maximum card boundaries en
- maximum card boundaries ja
- all matching cards in Settings

Then:

- bounds and all-card guidance are exposed

When:

- maximum becomes `{value}`

Then:

- visible and spoken counts agree

<a id="playwright-settings-10"></a>

### PLAYWRIGHT-SETTINGS-10 Explain autoplay interval boundaries

カテゴリ: `interaction`

区分: 正常系

Given:

- interval boundaries en autoplay=false playback=false
- interval boundaries en autoplay=false playback=true
- interval boundaries en autoplay=true playback=false
- interval boundaries en autoplay=true playback=true
- interval boundaries ja autoplay=false playback=false
- interval boundaries ja autoplay=false playback=true
- interval boundaries ja autoplay=true playback=false
- interval boundaries ja autoplay=true playback=true
- independent autoplay and playback settings

Then:

- interval bounds are exposed

When:

- interval becomes `{value}`

Then:

- the interval is described without changing the other preferences
- zero interval explains both hidden controls

<a id="playwright-settings-11"></a>

### PLAYWRIGHT-SETTINGS-11 Home shortcut

カテゴリ: `interaction`

区分: 正常系

Given:

- the real page

When:

- t is pressed with Ctrl, Meta and Alt

Then:

- the page stays open

When:

- t is pressed

Then:

- Decks is shown

<a id="playwright-settings-12"></a>

### PLAYWRIGHT-SETTINGS-12 Navigate Advanced by keyboard with and without a commit link

カテゴリ: `interaction`

区分: 正常系

Given:

- Advanced keyboard focus 1100px dark=false commit=false
- Advanced keyboard focus 1100px dark=false commit=true
- Advanced keyboard focus 1100px dark=true commit=false
- Advanced keyboard focus 1100px dark=true commit=true
- Advanced keyboard focus 360px dark=false commit=false
- Advanced keyboard focus 360px dark=false commit=true
- Advanced keyboard focus 360px dark=true commit=false
- Advanced keyboard focus 360px dark=true commit=true
- closed Advanced at the chosen viewport and palette

When:

- Tab reaches Advanced from the interval

Then:

- its closed focus outline is visible

When:

- Shift-Tab returns to the interval

Then:

- the interval is focused

When:

- Tab and Enter expand Advanced

Then:

- its open focus outline and version are visible
- a full commit link supports keyboard traversal, or unknown is shown without a link

When:

- `{key}` toggles the disclosure

Then:

- focus remains on the disclosure
- the final disclosure is open without preference or data changes

<a id="playwright-settings-13"></a>

### PLAYWRIGHT-SETTINGS-13 Switching the palette preserves all study settings

カテゴリ: `interaction`

区分: 正常系

Given:

- light mode, no maximum and an interval of three seconds

When:

- Dark mode is selected

Then:

- the page changes palette and only the dark preference changes

<a id="playwright-settings-14"></a>

### PLAYWRIGHT-SETTINGS-14 Apply language selection to the screen and document

カテゴリ: `interaction`

区分: 正常系

Given:

- ja resolves Japanese and survives a real preference rehydration
- system resolves Japanese and survives a real preference rehydration
- explicit English Settings in a Japanese browser

When:

- the language selection changes

Then:

- Japanese copy retains the selected preference

When:

- the browser reloads the real persisted preference store

Then:

- Japanese and the selection are restored

When:

- the Deck list and Add menu are opened

Then:

- deck creation is translated

<a id="playwright-settings-15"></a>

### PLAYWRIGHT-SETTINGS-15 Carry study options into the next session without changing existing progress

カテゴリ: `interaction`

区分: 正常系

Given:

- maximum 2, schedule true offers 2 matching cards
- maximum 2, schedule false offers 2 matching cards
- maximum 1, schedule true offers 1 matching cards
- maximum 1, schedule false offers 1 matching cards
- maximum 0, schedule true offers 3 matching cards
- maximum 0, schedule false offers 4 matching cards
- a session in progress and four cards tagged A, one due tomorrow, plus a card tagged only B

When:

- change the maximum and toggle the review schedule, then open Study Start

Then:

- Start applies the limit after the tag and due filters, with zero meaning all matches, without moving the current session

<a id="playwright-settings-16"></a>

### PLAYWRIGHT-SETTINGS-16 Preserve other preferences at both keyboard slider limits

カテゴリ: `interaction`

区分: 正常系

Given:

- interval boundaries en autoplay=false playback=false
- interval boundaries en autoplay=false playback=true
- interval boundaries en autoplay=true playback=false
- interval boundaries en autoplay=true playback=true
- interval boundaries ja autoplay=false playback=false
- interval boundaries ja autoplay=false playback=true
- interval boundaries ja autoplay=true playback=false
- interval boundaries ja autoplay=true playback=true
- independent autoplay and playback settings

Then:

- interval bounds are exposed

When:

- interval becomes `{value}`

Then:

- the interval is described without changing the other preferences
- zero interval explains both hidden controls

<a id="playwright-settings-17"></a>

### PLAYWRIGHT-SETTINGS-17 Migrate only the former default swipe assignments

カテゴリ: `interaction`

区分: 正常系

Given:

- reload legacy default swipe assignments
- reload custom swipe assignments
- a user without decks has version-one preferences and a saved swipe mapping

When:

- Settings reloads from the browser's saved preferences

Then:

- only legacy defaults migrate to easy up, hard down, again left and good right

<a id="playwright-settings-18"></a>

### PLAYWRIGHT-SETTINGS-18 Scroll only the application shell

カテゴリ: `interaction`

区分: 正常系

Given:

- only the application shell scrolls at 390x844
- only the application shell scrolls at 1280x800
- Settings at the chosen viewport with content taller than the viewport

When:

- the application shell scrolls to its end

Then:

- the window has no blank scroll range and the last setting is visible

<a id="playwright-settings-19"></a>

### PLAYWRIGHT-SETTINGS-19 Distinguish fields, sliders and switches from their surroundings

カテゴリ: `render`

区分: 正常系

Given:

- control edges and the off switch thumb stand out dark=false
- control edges and the off switch thumb stand out dark=true
- Settings in the chosen palette with the overlay switch off

When:

- the Language select, the Maximum cards slider track and the off switch track are measured

Then:

- each edge and the thumb reach 3:1 against what is behind them

<a id="playwright-settings-20"></a>

### PLAYWRIGHT-SETTINGS-20 Hides or keeps the answer on the next card as last chosen

カテゴリ: `interaction`

区分: 正常系

Given:

- standard preferences and a study session on its first card

When:

- the setting is turned off and Settings reloads

Then:

- the setting is still off

When:

- the first card is rated with its answer open

Then:

- the second card opens with its answer

When:

- the setting is turned on again and Settings reloads

Then:

- the setting is still on

When:

- the first card is rated with its answer open again

Then:

- the second card opens on its question

<a id="playwright-settings-21"></a>

### PLAYWRIGHT-SETTINGS-21 Settings changed in two open tabs are all kept

カテゴリ: `interaction`

区分: 正常系

Given:

- Settings is open in two tabs

When:

- the first tab limits new sessions to 20 cards

Then:

- the second tab shows the new limit

When:

- the second tab selects Dark mode

Then:

- the first tab becomes dark

When:

- the first tab reloads

Then:

- both changes are still set

<a id="playwright-settings-22"></a>

### PLAYWRIGHT-SETTINGS-22 Keep every focused control below the fixed header

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps focused controls below the header at 360x640
- keeps focused controls below the header at 1000x800
- the Settings page is open with the language focused

When:

- Tab moves down to Advanced

Then:

- the header covered no focused control

When:

- Shift+Tab moves back up to the language

Then:

- the header covered no focused control on the way back

<a id="playwright-settings-23"></a>

### PLAYWRIGHT-SETTINGS-23 Keep a slider value while scrolling from it with a finger

カテゴリ: `interaction`

区分: 正常系

Given:

- Settings shows a maximum of 10 cards in the middle of the screen

When:

- a finger on the right side of the slider moves straight down

Then:

- the page scrolls and the maximum stays 10

When:

- the page is reloaded

Then:

- the saved maximum is still 10

When:

- a finger moves sideways along the slider

Then:

- the maximum follows the finger
