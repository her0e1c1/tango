# Shared Components Playwright Integration テスト仕様書

## 目的

Check public component behavior through visible output, input and focus changes. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-SHARED-01 | interaction | 正常系 | [Choosing a menu item closes it and reports once](#playwright-shared-01) |
| PLAYWRIGHT-SHARED-02 | interaction | 正常系 | [Tag reports one user intent](#playwright-shared-02) |
| PLAYWRIGHT-SHARED-03 | interaction | 正常系 | [Style reports one user intent](#playwright-shared-03) |
| PLAYWRIGHT-SHARED-04 | interaction | 正常系 | [The range displays its new value and reports once](#playwright-shared-04) |
| PLAYWRIGHT-SHARED-05 | interaction | 正常系 | [Switch reports one user intent](#playwright-shared-05) |
| PLAYWRIGHT-SHARED-06 | interaction | 正常系 | [Fixed header remains clear of scrolling content](#playwright-shared-06) |
| PLAYWRIGHT-SHARED-07 | interaction | 正常系 | [Setting row changes its switch and reports once](#playwright-shared-07) |
| PLAYWRIGHT-SHARED-08 | render | 正常系 | [Repeated settings forms retain independent accessible IDs](#playwright-shared-08) |
| PLAYWRIGHT-SHARED-09 | interaction | 正常系 | [Account presentation reports sign-in](#playwright-shared-09) |
| PLAYWRIGHT-SHARED-10 | render | 正常系 | [Pending Account sign-in is busy](#playwright-shared-10) |
| PLAYWRIGHT-SHARED-11 | render | 正常系 | [Japanese Account preserves its profile](#playwright-shared-11) |
| PLAYWRIGHT-SHARED-12 | interaction | 正常系 | [Period picker emits a numeric preset and exposes custom dates](#playwright-shared-12) |
| PLAYWRIGHT-SHARED-13 | render | 正常系 | [Recent session statuses en](#playwright-shared-13) |
| PLAYWRIGHT-SHARED-14 | interaction | 正常系 | [Expanding recent sessions relates the button to its full list](#playwright-shared-14) |
| PLAYWRIGHT-SHARED-15 | render | 正常系 | [Summary component 30-day aggregate](#playwright-shared-15) |
| PLAYWRIGHT-SHARED-16 | interaction | 正常系 | [Daily table expands and pages its prepared rows](#playwright-shared-16) |
| PLAYWRIGHT-SHARED-20 | interaction | 正常系 | [Fixed header remains clear of scrolling content](#playwright-shared-20) |
| PLAYWRIGHT-SHARED-21 | render | 正常系 | [Disabling the fixed header keeps normal flow](#playwright-shared-21) |
| PLAYWRIGHT-SHARED-17 | interaction | 正常系 | [SettingsForm reflects local values and supplied build metadata](#playwright-shared-17) |
| PLAYWRIGHT-SHARED-18 | interaction | 正常系 | [Maximum card boundaries en](#playwright-shared-18) |
| PLAYWRIGHT-SHARED-19 | interaction | 正常系 | [Interval boundaries en autoplay=false playback=false](#playwright-shared-19) |
| PLAYWRIGHT-SHARED-22 | render | 正常系 | [Caller classes override text control defaults](#playwright-shared-22) |
| PLAYWRIGHT-SHARED-23 | render | 正常系 | [The focused notification dismiss control stands out from every tone](#playwright-shared-23) |
| PLAYWRIGHT-SHARED-24 | render | 正常系 | [Highlighted code stays readable in the light theme](#playwright-shared-24) |
| PLAYWRIGHT-SHARED-45 | render | 正常系 | [Text fields and lists have text large enough that iOS does not zoom in on them](#playwright-shared-45) |
| PLAYWRIGHT-SHARED-65 | render | 正常系 | [Page content stays beside a landscape notch, in line with the header](#playwright-shared-65) |
| PLAYWRIGHT-SHARED-66 | interaction | 正常系 | [Scroll with the keyboard right after a page opens](#playwright-shared-66) |
| PLAYWRIGHT-SHARED-67 | interaction | 正常系 | [Keep the focus in the header when its actions and its menu replace each other](#playwright-shared-67) |

<a id="playwright-shared-01"></a>

### PLAYWRIGHT-SHARED-01 Choosing a menu item closes it and reports once

カテゴリ: `interaction`

区分: 正常系

Given:

- the closed document actions menu

When:

- the menu is opened

Then:

- document actions are visible

When:

- Download is chosen

Then:

- Download is called once and the menu closes

<a id="playwright-shared-02"></a>

### PLAYWRIGHT-SHARED-02 Tag reports one user intent

カテゴリ: `interaction`

区分: 正常系

Given:

- the real component and its public callback

When:

- the control is activated

Then:

- the callback receives the exact intent once

<a id="playwright-shared-03"></a>

### PLAYWRIGHT-SHARED-03 Style reports one user intent

カテゴリ: `interaction`

区分: 正常系

Given:

- the real component and its public callback

When:

- the control is activated

Then:

- the callback receives the exact intent once

<a id="playwright-shared-04"></a>

### PLAYWRIGHT-SHARED-04 The range displays its new value and reports once

カテゴリ: `interaction`

区分: 正常系

Given:

- the controlled range at 40

When:

- one keyboard increment is made

Then:

- 41 is displayed and reported once

<a id="playwright-shared-05"></a>

### PLAYWRIGHT-SHARED-05 Switch reports one user intent

カテゴリ: `interaction`

区分: 正常系

Given:

- the real component and its public callback

When:

- the control is activated

Then:

- the callback receives the exact intent once

<a id="playwright-shared-06"></a>

### PLAYWRIGHT-SHARED-06 Fixed header remains clear of scrolling content

カテゴリ: `interaction`

区分: 正常系

Given:

- eight sections below a fixed header

Then:

- the first section starts below the header

When:

- the shell scrolls to its bottom

Then:

- content scrolls but the header retains its viewport position

<a id="playwright-shared-07"></a>

### PLAYWRIGHT-SHARED-07 Setting row changes its switch and reports once

カテゴリ: `interaction`

区分: 正常系

Given:

- a checked setting and an independent unchecked setting

When:

- the first switch is toggled

Then:

- the switch is unchecked and reports once

<a id="playwright-shared-08"></a>

### PLAYWRIGHT-SHARED-08 Repeated settings forms retain independent accessible IDs

カテゴリ: `render`

区分: 正常系

Given:

- two real settings forms

When:

- Display the shared view.

Then:

- every section owns its heading and explanations

<a id="playwright-shared-09"></a>

### PLAYWRIGHT-SHARED-09 Account presentation reports sign-in

カテゴリ: `interaction`

区分: 正常系

Given:

- Account presentation reports sign-in
- Account presentation reports sign-out
- prepared Account props

Then:

- the identity is visible

When:

- the account operation is selected

Then:

- its public callback is called

<a id="playwright-shared-10"></a>

### PLAYWRIGHT-SHARED-10 Pending Account sign-in is busy

カテゴリ: `render`

区分: 正常系

Given:

- pending Account sign-in is busy
- pending Account sign-out is busy
- a pending Account operation

When:

- Display the shared view.

Then:

- the operation is disabled and announced busy

<a id="playwright-shared-11"></a>

### PLAYWRIGHT-SHARED-11 Japanese Account preserves its profile

カテゴリ: `render`

区分: 正常系

Given:

- Japanese and a linked profile

When:

- Display the shared view.

Then:

- fixed copy is translated and profile is unchanged

<a id="playwright-shared-12"></a>

### PLAYWRIGHT-SHARED-12 Period picker emits a numeric preset and exposes custom dates

カテゴリ: `interaction`

区分: 正常系

Given:

- the 30-day period picker

Then:

- 30 days is selected

When:

- 7 days is selected

Then:

- the numeric preset is reported

When:

- custom dates are requested

Then:

- Start date is visible

<a id="playwright-shared-13"></a>

### PLAYWRIGHT-SHARED-13 Recent session statuses en

カテゴリ: `render`

区分: 正常系

Given:

- recent session statuses en
- recent session statuses ja
- completed, abandoned and unfinished sessions

When:

- Display the shared view.

Then:

- each result and missing ending time are visible

<a id="playwright-shared-14"></a>

### PLAYWRIGHT-SHARED-14 Expanding recent sessions relates the button to its full list

カテゴリ: `interaction`

区分: 正常系

Given:

- ten sessions with three initially displayed

When:

- all sessions are requested

Then:

- all ten are in the controlled expanded list

<a id="playwright-shared-15"></a>

### PLAYWRIGHT-SHARED-15 Summary component 30-day aggregate

カテゴリ: `render`

区分: 正常系

Given:

- summary component 30-day aggregate
- summary component 90-day aggregate
- the prepared chart data

When:

- Display the shared view.

Then:

- the chart and aggregation unit are visible

<a id="playwright-shared-16"></a>

### PLAYWRIGHT-SHARED-16 Daily table expands and pages its prepared rows

カテゴリ: `interaction`

区分: 正常系

Given:

- ninety prepared days with a collapsed table

When:

- daily counts are expanded

Then:

- thirty rows and the header are visible

When:

- older dates are selected

Then:

- the second page is shown

<a id="playwright-shared-20"></a>

### PLAYWRIGHT-SHARED-20 Fixed header remains clear of scrolling content

カテゴリ: `interaction`

区分: 正常系

Given:

- eight sections below a fixed header

Then:

- the first section starts below the header

When:

- the shell scrolls to its bottom

Then:

- content scrolls but the header retains its viewport position

<a id="playwright-shared-21"></a>

### PLAYWRIGHT-SHARED-21 Disabling the fixed header keeps normal flow

カテゴリ: `render`

区分: 正常系

Given:

- the app layout with fixed header disabled

When:

- Display the shared view.

Then:

- the static header precedes content

<a id="playwright-shared-17"></a>

### PLAYWRIGHT-SHARED-17 SettingsForm reflects local values and supplied build metadata

カテゴリ: `interaction`

区分: 正常系

Given:

- SettingsForm with fixed build metadata and prepared preferences

Then:

- the form describes automatic saving and excludes account operations

When:

- Advanced is opened

Then:

- supplied version and commit are displayed

When:

- local Language is set to Japanese

Then:

- the selected form value is Japanese

When:

- `{name}` is toggled

Then:

- its local value changes

When:

- maximum cards is changed to 31

Then:

- the English local form displays 31 cards and the overlay explanation

<a id="playwright-shared-18"></a>

### PLAYWRIGHT-SHARED-18 Maximum card boundaries en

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

<a id="playwright-shared-19"></a>

### PLAYWRIGHT-SHARED-19 Interval boundaries en autoplay=false playback=false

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

<a id="playwright-shared-22"></a>

### PLAYWRIGHT-SHARED-22 Caller classes override text control defaults

カテゴリ: `render`

区分: 正常系

Given:

- an input, a textarea, and a select whose callers set height, line height, and width

When:

- Display the shared view.

Then:

- each control uses the caller's value instead of its default

<a id="playwright-shared-23"></a>

### PLAYWRIGHT-SHARED-23 The focused notification dismiss control stands out from every tone

カテゴリ: `render`

区分: 正常系

Given:

- the focused dismiss control stands out tone=neutral dark=false
- the focused dismiss control stands out tone=neutral dark=true
- the focused dismiss control stands out tone=success dark=false
- the focused dismiss control stands out tone=success dark=true
- the focused dismiss control stands out tone=warning dark=false
- the focused dismiss control stands out tone=warning dark=true
- the focused dismiss control stands out tone=error dark=false
- the focused dismiss control stands out tone=error dark=true
- a neutral, success, warning or error notification in the light or dark theme

When:

- the keyboard moves focus to its dismiss control

Then:

- the focus outline has at least 3:1 contrast with the notification

<a id="playwright-shared-24"></a>

### PLAYWRIGHT-SHARED-24 Highlighted code stays readable in the light theme

カテゴリ: `render`

区分: 正常系

Given:

- code in several languages

When:

- the light theme highlights it

Then:

- every highlighted word has at least 4.5:1 contrast with its background

<a id="playwright-shared-45"></a>

### PLAYWRIGHT-SHARED-45 Text fields and lists have text large enough that iOS does not zoom in on them

カテゴリ: `render`

区分: 正常系

Given:

- tag editor fields at 375 pixels
- tag editor fields at 320 pixels
- deck form fields at 375 pixels
- deck form fields at 320 pixels
- card list fields at 375 pixels
- card list fields at 320 pixels
- memory state fields at 375 pixels
- memory state fields at 320 pixels
- study history fields at 375 pixels
- study history fields at 320 pixels
- a phone screen 375 or 320 pixels wide

When:

- the tag editor, deck form, card list, memory state or study history shows its fields

Then:

- the text of every field is 16px
- every field and the buttons in its row stay within the screen

<a id="playwright-shared-65"></a>

### PLAYWRIGHT-SHARED-65 Page content stays beside a landscape notch, in line with the header

カテゴリ: `render`

区分: 正常系

Given:

- deck list keeps its content inside the side safe areas
- card list keeps its content inside the side safe areas
- study history keeps its content inside the side safe areas
- import keeps its content inside the side safe areas
- a landscape phone 812 pixels wide with a 47-pixel safe area on the left and right

When:

- the deck list, the card list, study history or import opens

Then:

- the page heading starts where the header's content starts, inside the left safe area
- every button below the header ends inside the right safe area

<a id="playwright-shared-66"></a>

### PLAYWRIGHT-SHARED-66 Scroll with the keyboard right after a page opens

カテゴリ: `interaction`

区分: 正常系

Given:

- PageDown scrolls right after a page opens or reloads
- Space scrolls right after a page opens or reloads
- ArrowDown scrolls right after a page opens or reloads
- End scrolls right after a page opens or reloads
- Settings with content taller than the viewport was just opened

Then:

- no focus ring is drawn around the page

When:

- a scrolling key is pressed without clicking or pressing Tab first

Then:

- the page scrolls down

When:

- the page is reloaded and the same key is pressed

Then:

- the page scrolls down again

<a id="playwright-shared-67"></a>

### PLAYWRIGHT-SHARED-67 Keep the focus in the header when its actions and its menu replace each other

カテゴリ: `interaction`

区分: 正常系

Given:

- Settings is open in a wide window with the Account action focused

When:

- the window narrows to the last width that shows the actions

Then:

- the action keeps the focus

When:

- the window narrows by one more pixel

Then:

- the Menu button that replaced the actions has the focus

When:

- the menu opens, its Account item is focused and the window widens again

Then:

- the Account action has the focus and nothing was opened

When:

- Study history is focused and the window narrows again

Then:

- Study history, which both widths show, keeps the focus
