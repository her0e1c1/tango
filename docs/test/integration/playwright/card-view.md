# Card View Playwright Integration テスト仕様書

## 目的

Check card details, memory estimates and unavailable cards. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-CARD-VIEW-01 | interaction | 正常系 | [Reads both sides and edits the same card](#playwright-card-view-01) |
| PLAYWRIGHT-CARD-VIEW-02 | interaction | 正常系 | [Reads both sides and edits the same card](#playwright-card-view-02) |
| PLAYWRIGHT-CARD-VIEW-03 | render | 異常系 | [Explains a missing card and returns home](#playwright-card-view-03) |
| PLAYWRIGHT-CARD-VIEW-04 | interaction | 正常系 | [Consumes a changed Card route inside the application shell](#playwright-card-view-04) |
| PLAYWRIGHT-CARD-VIEW-05 | interaction | 正常系 | [Consumes a changed Card route inside the application shell](#playwright-card-view-05) |
| PLAYWRIGHT-CARD-VIEW-06 | render | 正常系 | [An unrated card shows no invented numeric memory state](#playwright-card-view-06) |
| PLAYWRIGHT-CARD-VIEW-07 | interaction | 正常系 | [Refresh memory estimates on card changes, reopening and each day counted from the last review](#playwright-card-view-07) |
| PLAYWRIGHT-CARD-VIEW-08 | interaction | 正常系 | [Show rated memory at the current time and switch chart ranges](#playwright-card-view-08) |
| PLAYWRIGHT-CARD-VIEW-09 | interaction | 異常系 | [Retains recovery guidance on an unavailable card route view](#playwright-card-view-09) |
| PLAYWRIGHT-CARD-VIEW-10 | interaction | 異常系 | [Explains a missing card and returns home](#playwright-card-view-10) |
| PLAYWRIGHT-CARD-VIEW-11 | render | 異常系 | [Distinguish unreadable memory from an unrated card](#playwright-card-view-11) |
| PLAYWRIGHT-CARD-VIEW-12 | interaction | 正常系 | [Flips a short front from the blank area above or below it](#playwright-card-view-12) |
| PLAYWRIGHT-CARD-VIEW-13 | render | 正常系 | [Marks Markdown list items with a disc and a number](#playwright-card-view-13) |
| PLAYWRIGHT-CARD-VIEW-14 | interaction | 正常系 | [Shows a math answer without a blank gap and wheels a wide formula sideways inside the card](#playwright-card-view-14) |
| PLAYWRIGHT-CARD-VIEW-15 | interaction | 正常系 | [Scrolls a long math answer with one wheel tick when its last line has a fraction](#playwright-card-view-15) |
| PLAYWRIGHT-CARD-VIEW-16 | render | 正常系 | [Draw task list checkboxes in the app's theme](#playwright-card-view-16) |
| PLAYWRIGHT-CARD-VIEW-27 | render | 正常系 | [Keeps the line breaks and indentation of a plain front](#playwright-card-view-27) |
| PLAYWRIGHT-CARD-VIEW-47 | render | 正常系 | [Enlarges every part of a math answer with the text size](#playwright-card-view-47) |
| PLAYWRIGHT-CARD-VIEW-48 | interaction | 正常系 | [Follows a footnote and its backlink to text below the fixed header](#playwright-card-view-48) |
| PLAYWRIGHT-CARD-VIEW-49 | interaction | 正常系 | [Select answer text by dragging without flipping the card](#playwright-card-view-49) |
| PLAYWRIGHT-CARD-VIEW-50 | interaction | 正常系 | [Reach the right end of a long formula on its own line at 320px](#playwright-card-view-50) |
| PLAYWRIGHT-CARD-VIEW-51 | render | 異常系 | [Keep the text around mistyped formulas](#playwright-card-view-51) |

<a id="playwright-card-view-01"></a>

### PLAYWRIGHT-CARD-VIEW-01 Reads both sides and edits the same card

カテゴリ: `interaction`

区分: 正常系

Given:

- one requested card and other unrelated cards

When:

- the answer and then front are displayed

Then:

- only the requested card's front appears

When:

- Back then Front are selected

Then:

- the same card's edit form has its front

When:

- Back is selected in the editor

Then:

- the same answer is available

<a id="playwright-card-view-02"></a>

### PLAYWRIGHT-CARD-VIEW-02 Reads both sides and edits the same card

カテゴリ: `interaction`

区分: 正常系

Given:

- one requested card and other unrelated cards

When:

- the answer and then front are displayed

Then:

- only the requested card's front appears

When:

- Back then Front are selected

Then:

- the same card's edit form has its front

When:

- Back is selected in the editor

Then:

- the same answer is available

<a id="playwright-card-view-03"></a>

### PLAYWRIGHT-CARD-VIEW-03 Explains a missing card and returns home

カテゴリ: `render`

区分: 異常系

Given:

- the requested card is missing

When:

- the unavailable route renders

Then:

- the missing explanation excludes unrelated answers

When:

- Go home is chosen

Then:

- the Deck list opens

<a id="playwright-card-view-04"></a>

### PLAYWRIGHT-CARD-VIEW-04 Consumes a changed Card route inside the application shell

カテゴリ: `interaction`

区分: 正常系

Given:

- the first Card route is open in the shell

When:

- same-document browser history changes the Card id

Then:

- the new answer appears in the same shell

<a id="playwright-card-view-05"></a>

### PLAYWRIGHT-CARD-VIEW-05 Consumes a changed Card route inside the application shell

カテゴリ: `interaction`

区分: 正常系

Given:

- the first Card route is open in the shell

When:

- same-document browser history changes the Card id

Then:

- the new answer appears in the same shell

<a id="playwright-card-view-06"></a>

### PLAYWRIGHT-CARD-VIEW-06 An unrated card shows no invented numeric memory state

カテゴリ: `render`

区分: 正常系

Given:

- an unrated anonymously owned card

When:

- the memory section is read

Then:

- FSRS has not started and no curve or percentage is presented

<a id="playwright-card-view-07"></a>

### PLAYWRIGHT-CARD-VIEW-07 Refresh memory estimates on card changes, reopening and each day counted from the last review

カテゴリ: `interaction`

区分: 正常系

Given:

- refreshes the reference time after switch
- refreshes the reference time after return
- refreshes the reference time after day-change
- a rated card displayed one second before another day is counted since its last review

When:

- the reference time advances and the specified viewing event occurs

Then:

- the reference label and chart belong to the currently displayed card and the new reference time

<a id="playwright-card-view-08"></a>

### PLAYWRIGHT-CARD-VIEW-08 Show rated memory at the current time and switch chart ranges

カテゴリ: `interaction`

区分: 正常系

Given:

- rated memory shows both chart ranges at 375px en dark=false schedule=false
- rated memory shows both chart ranges at 375px en dark=false schedule=true
- rated memory shows both chart ranges at 375px en dark=true schedule=false
- rated memory shows both chart ranges at 375px en dark=true schedule=true
- rated memory shows both chart ranges at 1280px en dark=false schedule=false
- rated memory shows both chart ranges at 1280px en dark=false schedule=true
- rated memory shows both chart ranges at 1280px en dark=true schedule=false
- rated memory shows both chart ranges at 1280px en dark=true schedule=true
- rated memory shows both chart ranges at 375px ja dark=false schedule=false
- rated memory shows both chart ranges at 375px ja dark=false schedule=true
- rated memory shows both chart ranges at 375px ja dark=true schedule=false
- rated memory shows both chart ranges at 375px ja dark=true schedule=true
- rated memory shows both chart ranges at 1280px ja dark=false schedule=false
- rated memory shows both chart ranges at 1280px ja dark=false schedule=true
- rated memory shows both chart ranges at 1280px ja dark=true schedule=false
- rated memory shows both chart ranges at 1280px ja dark=true schedule=true
- an anonymously owned rated card at its fixed last review time

When:

- memory estimates and the chart are read

Then:

- recall, reference time, saved review time and retention target are described separately

When:

- the user selects long-term and short-term chart ranges

Then:

- changing the visible period preserves the same current estimate

Given:

- elapsed hours reduce recall without changing saved review metadata for memory-short
- elapsed hours reduce recall without changing saved review metadata for memory-long
- a rated card with a fixed last review and next due time

When:

- two hours pass and the viewing page regains focus

Then:

- current recall falls and the reference advances while saved review dates remain unchanged

Given:

- expands the long-term curve for a mature 180-day review interval
- a mature rated Card whose next review is 180 days after the fixed current review time

When:

- read the short-term chart and saved review dates

Then:

- the short-term chart includes the last-review, current-time, next-review, and target markers

When:

- select the long-term range for the same mature Card

Then:

- the visible period at least doubles, the next-review marker stays inside the chart and saved values are unchanged

<a id="playwright-card-view-09"></a>

### PLAYWRIGHT-CARD-VIEW-09 Retains recovery guidance on an unavailable card route view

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

<a id="playwright-card-view-10"></a>

### PLAYWRIGHT-CARD-VIEW-10 Explains a missing card and returns home

カテゴリ: `interaction`

区分: 異常系

Given:

- the requested card is missing

When:

- the unavailable route renders

Then:

- the missing explanation excludes unrelated answers

When:

- Go home is chosen

Then:

- the Deck list opens

<a id="playwright-card-view-11"></a>

### PLAYWRIGHT-CARD-VIEW-11 Distinguish unreadable memory from an unrated card

カテゴリ: `render`

区分: 異常系

Given:

- unreadable memory is unavailable rather than unrated count=1
- unreadable memory is unavailable rather than unrated count=2
- card data that could not be read is excluded by the persistence boundary

When:

- the unavailable card route renders

Then:

- the recovery warning identifies unreadable data without showing an unrated estimate

<a id="playwright-card-view-12"></a>

### PLAYWRIGHT-CARD-VIEW-12 Flips a short front from the blank area above or below it

カテゴリ: `interaction`

区分: 正常系

Given:

- a card with a short front, at 390x844
- the front is shown

When:

- tap the blank area `{side}` the front

Then:

- the card flips to its answer

<a id="playwright-card-view-13"></a>

### PLAYWRIGHT-CARD-VIEW-13 Marks Markdown list items with a disc and a number

カテゴリ: `render`

区分: 正常系

Given:

- a math Deck card whose answer has an unordered and an ordered list

When:

- the card view shows the answer

Then:

- bullets mark the unordered items and numbers mark the ordered items

<a id="playwright-card-view-14"></a>

### PLAYWRIGHT-CARD-VIEW-14 Shows a math answer without a blank gap and wheels a wide formula sideways inside the card

カテゴリ: `interaction`

区分: 正常系

Given:

- a 390x844 card view shows a math answer that opens with a wide inline formula

When:

- the pointer wheels sideways over the inline formula

Then:

- the formula scrolls inside the answer, the page stays put, and no blank line leads

<a id="playwright-card-view-15"></a>

### PLAYWRIGHT-CARD-VIEW-15 Scrolls a long math answer with one wheel tick when its last line has a fraction

カテゴリ: `interaction`

区分: 正常系

Given:

- a 390x844 card view shows a long math answer whose last line has an inline fraction

When:

- the pointer wheels down once over the middle of the answer

Then:

- the answer scrolls by about one wheel step

<a id="playwright-card-view-16"></a>

### PLAYWRIGHT-CARD-VIEW-16 Draw task list checkboxes in the app's theme

カテゴリ: `render`

区分: 正常系

Given:

- draws task list checkboxes in the light app theme on a dark system
- draws task list checkboxes in the dark app theme on a light system
- the system theme differs from the app theme

When:

- the card view shows a task list

Then:

- its checkboxes follow the app theme

<a id="playwright-card-view-27"></a>

### PLAYWRIGHT-CARD-VIEW-27 Keeps the line breaks and indentation of a plain front

カテゴリ: `render`

区分: 正常系

Given:

- a card whose plain front has three lines, the last one indented

When:

- the card view shows the front

Then:

- the front shows three lines with the indentation

When:

- Deck View opens the same card

Then:

- the front shows the same three lines

<a id="playwright-card-view-47"></a>

### PLAYWRIGHT-CARD-VIEW-47 Enlarges every part of a math answer with the text size

カテゴリ: `render`

区分: 正常系

Given:

- the card view shows a math answer with a code block, a formula and a footnote

When:

- the text size is raised to 200%

Then:

- the text, the code block, the formula and the footnote are all twice as large

<a id="playwright-card-view-48"></a>

### PLAYWRIGHT-CARD-VIEW-48 Follows a footnote and its backlink to text below the fixed header

カテゴリ: `interaction`

区分: 正常系

Given:

- a 360x640 card view shows a long math answer that ends with a footnote

When:

- the footnote reference is clicked

Then:

- the whole footnote shows below the header

When:

- the link back to the reference is clicked

Then:

- the reference shows below the header

When:

- ordinary answer text is clicked

Then:

- the card flips to its front

<a id="playwright-card-view-49"></a>

### PLAYWRIGHT-CARD-VIEW-49 Select answer text by dragging without flipping the card

カテゴリ: `interaction`

区分: 正常系

Given:

- selects plain answer text by dragging without flipping the card
- selects code answer text by dragging without flipping the card
- selects Markdown answer text by dragging without flipping the card
- the card view shows the plain, code or Markdown answer of the card

When:

- the pointer drags from the start of the first line of the answer

Then:

- that text is selected and the answer stays shown

When:

- the same line is clicked beside the selected text

Then:

- the card flips to its front

<a id="playwright-card-view-50"></a>

### PLAYWRIGHT-CARD-VIEW-50 Reach the right end of a long formula on its own line at 320px

カテゴリ: `interaction`

区分: 正常系

Given:

- reaches the right end of a long light formula on its own line at 320px
- reaches the right end of a long dark formula on its own line at 320px
- a 320x568 screen

When:

- the card view shows an answer with a long formula on its own line in the light or dark theme

Then:

- the formula starts below the text, its right end is out of sight and the page is not wider

When:

- the pointer wheels sideways over the formula

Then:

- its right end is readable, and neither the text above nor the page has moved sideways

<a id="playwright-card-view-51"></a>

### PLAYWRIGHT-CARD-VIEW-51 Keep the text around mistyped formulas

カテゴリ: `render`

区分: 異常系

Given:

- keeps the text around mistyped formulas in the light theme
- keeps the text around mistyped formulas in the dark theme
- a card whose answer has an unfinished formula in a sentence, a correct one in the next sentence and an unfinished one on its own line

When:

- the card view shows the answer in the light or dark theme

Then:

- each unfinished formula shows as it was typed, and the correct one is drawn
- every sentence around them is complete and stands out from the background
