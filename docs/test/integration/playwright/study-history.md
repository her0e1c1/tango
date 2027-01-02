# Study History Playwright Integration テスト仕様書

## 目的

Check study totals, date ranges, time zones, source warnings and history updates. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-STUDY-HISTORY-01 | interaction | 正常系 | [A preset updates its period and aggregate](#playwright-study-history-01) |
| PLAYWRIGHT-STUDY-HISTORY-02 | interaction | 正常系 | [Explicit inclusive dates update history](#playwright-study-history-02) |
| PLAYWRIGHT-STUDY-HISTORY-03 | interaction | 正常系 | [Expand the first thirty daily rows](#playwright-study-history-03) |
| PLAYWRIGHT-STUDY-HISTORY-04 | interaction | 正常系 | [Daily paging retains each older date's counts](#playwright-study-history-04) |
| PLAYWRIGHT-STUDY-HISTORY-05 | render | 正常系 | [Session outcomes en](#playwright-study-history-05) |
| PLAYWRIGHT-STUDY-HISTORY-06 | render | 正常系 | [Session outcomes ja](#playwright-study-history-06) |
| PLAYWRIGHT-STUDY-HISTORY-07 | interaction | 正常系 | [Every recent session can be expanded](#playwright-study-history-07) |
| PLAYWRIGHT-STUDY-HISTORY-08 | render | 正常系 | [30-day graph describes its period, scale and aggregate](#playwright-study-history-08) |
| PLAYWRIGHT-STUDY-HISTORY-09 | render | 正常系 | [A 90-day chart explains grouped counts](#playwright-study-history-09) |
| PLAYWRIGHT-STUDY-HISTORY-23 | render | 正常系 | [Distinguish starts and completions from the chart background](#playwright-study-history-23) |
| PLAYWRIGHT-STUDY-HISTORY-10 | interaction | 正常系 | [Keeps Deck selection in the URL across navigation and reload](#playwright-study-history-10) |
| PLAYWRIGHT-STUDY-HISTORY-11 | interaction | 正常系 | [Selects presets and inclusive dates while preserving Deck and URL navigation](#playwright-study-history-11) |
| PLAYWRIGHT-STUDY-HISTORY-12 | render | 正常系 | [Distinguish cached results from complete history](#playwright-study-history-12) |
| PLAYWRIGHT-STUDY-HISTORY-22 | render | 正常系 | [An anonymous phone shows the numbers and the warning first](#playwright-study-history-22) |
| PLAYWRIGHT-STUDY-HISTORY-24 | render | 正常系 | [A phone shows both dates and both totals side by side](#playwright-study-history-24) |
| PLAYWRIGHT-STUDY-HISTORY-13 | interaction | 正常系 | [Include both calendar dates and the selected deck](#playwright-study-history-13) |
| PLAYWRIGHT-STUDY-HISTORY-14 | interaction | 正常系 | [Discard late history results after a filter change](#playwright-study-history-14) |
| PLAYWRIGHT-STUDY-HISTORY-15 | interaction | 正常系 | [Refresh relative periods at midnight](#playwright-study-history-15) |
| PLAYWRIGHT-STUDY-HISTORY-16 | interaction | 正常系 | [Shows one completed run consistently across thirty daily counts](#playwright-study-history-16) |
| PLAYWRIGHT-STUDY-HISTORY-17 | render | 正常系 | [Excludes abandoned study and deleted Decks from completion counts](#playwright-study-history-17) |
| PLAYWRIGHT-STUDY-HISTORY-18 | interaction | 異常系 | [Retry failures without partial totals](#playwright-study-history-18) |
| PLAYWRIGHT-STUDY-HISTORY-19 | interaction | 異常系 | [Keep the current period after an invalid date](#playwright-study-history-19) |
| PLAYWRIGHT-STUDY-HISTORY-20 | interaction | 異常系 | [Recover from an invalid URL period](#playwright-study-history-20) |
| PLAYWRIGHT-STUDY-HISTORY-21 | render | 異常系 | [Keeps unavailable Deck selection without displaying all history](#playwright-study-history-21) |
| PLAYWRIGHT-STUDY-HISTORY-25 | render | 正常系 | [Lists Decks by name after All decks](#playwright-study-history-25) |
| PLAYWRIGHT-STUDY-HISTORY-26 | interaction | 正常系 | [Close and reopen the custom dates without changing the period](#playwright-study-history-26) |
| PLAYWRIGHT-STUDY-HISTORY-27 | interaction | 正常系 | [Opens the Deck of a recent session and returns to the same history](#playwright-study-history-27) |
| PLAYWRIGHT-STUDY-HISTORY-28 | render | 正常系 | [Tell the years apart on a chart that spans several years](#playwright-study-history-28) |
| PLAYWRIGHT-STUDY-HISTORY-29 | interaction | 正常系 | [A phone at 200% text can read every total and daily count](#playwright-study-history-29) |
| PLAYWRIGHT-STUDY-HISTORY-30 | interaction | 正常系 | [Keep the reading position in the daily table at midnight](#playwright-study-history-30) |
| PLAYWRIGHT-STUDY-HISTORY-32 | interaction | 正常系 | [A tap or the arrow keys show the dates and counts of a bar](#playwright-study-history-32) |

<a id="playwright-study-history-01"></a>

### PLAYWRIGHT-STUDY-HISTORY-01 A preset updates its period and aggregate

カテゴリ: `interaction`

区分: 正常系

Given:

- the 30-day history

When:

- 7 days is selected

Then:

- dates and both aggregates follow the preset

<a id="playwright-study-history-02"></a>

### PLAYWRIGHT-STUDY-HISTORY-02 Explicit inclusive dates update history

カテゴリ: `interaction`

区分: 正常系

Given:

- history period presets

When:

- June 29–30 is applied

Then:

- the custom selection contains both dates' records

<a id="playwright-study-history-03"></a>

### PLAYWRIGHT-STUDY-HISTORY-03 Expand the first thirty daily rows

カテゴリ: `interaction`

区分: 正常系

Given:

- collapsed 90-day history

When:

- daily counts are opened

Then:

- thirty dates, counts and older navigation are shown

<a id="playwright-study-history-04"></a>

### PLAYWRIGHT-STUDY-HISTORY-04 Daily paging retains each older date's counts

カテゴリ: `interaction`

区分: 正常系

Given:

- the first thirty days are expanded

When:

- older dates are selected

Then:

- the second page replaces the first and newer navigation is available

When:

- Enter on Older dates reaches the oldest page

Then:

- Older dates is unavailable but keeps the focus on screen

When:

- Shift+Tab and Enter go one page back

Then:

- the middle page is shown and Newer dates is available with the focus

When:

- Enter reaches the newest page

Then:

- Newer dates is unavailable but keeps the focus on screen

<a id="playwright-study-history-05"></a>

### PLAYWRIGHT-STUDY-HISTORY-05 Session outcomes en

カテゴリ: `render`

区分: 正常系

Given:

- completed, abandoned and unfinished history

When:

- Display the study history view.

Then:

- outcomes are distinct and deck names are preserved

<a id="playwright-study-history-06"></a>

### PLAYWRIGHT-STUDY-HISTORY-06 Session outcomes ja

カテゴリ: `render`

区分: 正常系

Given:

- completed, abandoned and unfinished history

When:

- Display the study history view.

Then:

- outcomes are distinct and deck names are preserved

<a id="playwright-study-history-07"></a>

### PLAYWRIGHT-STUDY-HISTORY-07 Every recent session can be expanded

カテゴリ: `interaction`

区分: 正常系

Given:

- ten recent sessions

When:

- all ten are requested

Then:

- all sessions expose their deck and target-card count

<a id="playwright-study-history-08"></a>

### PLAYWRIGHT-STUDY-HISTORY-08 30-day graph describes its period, scale and aggregate

カテゴリ: `render`

区分: 正常系

Given:

- records inside and outside the 30-day period

When:

- Display the study history view.

Then:

- graph, period, scale and ten starts are displayed

<a id="playwright-study-history-09"></a>

### PLAYWRIGHT-STUDY-HISTORY-09 A 90-day chart explains grouped counts

カテゴリ: `render`

区分: 正常系

Given:

- history across 90 days

When:

- Display the study history view.

Then:

- seven-day grouping and eleven starts are shown

<a id="playwright-study-history-23"></a>

### PLAYWRIGHT-STUDY-HISTORY-23 Distinguish starts and completions from the chart background

カテゴリ: `render`

区分: 正常系

Given:

- both chart series stand out from the page dark=false forced colors=false
- both chart series stand out from the page dark=true forced colors=false
- both chart series stand out from the page dark=false forced colors=true
- both chart series stand out from the page dark=true forced colors=true
- today's start and completion in the chosen palette

When:

- today's Started and Completed bars are measured

Then:

- each series reaches 3:1 against the chart background
- Started stays striped and Completed stays solid

<a id="playwright-study-history-10"></a>

### PLAYWRIGHT-STUDY-HISTORY-10 Keeps Deck selection in the URL across navigation and reload

カテゴリ: `interaction`

区分: 正常系

Given:

- A deck with no study records

When:

- Open study history from that deck

Then:

- The URL-scoped deck is selected

When:

- Select all decks and navigate back

Then:

- The original deck selection is restored

When:

- Navigate forward

Then:

- All-decks selection returns

When:

- Reload study history

Then:

- The all-decks selection and empty state remain

When:

- Expand daily counts

Then:

- Thirty days of history are available

<a id="playwright-study-history-11"></a>

### PLAYWRIGHT-STUDY-HISTORY-11 Selects presets and inclusive dates while preserving Deck and URL navigation

カテゴリ: `interaction`

区分: 正常系

Given:

- Study history at its initial period

When:

- Select seven days and expand daily counts

Then:

- Seven daily rows and their heading are shown

When:

- Select the ninety-day period

Then:

- The chart groups counts by seven days

When:

- Expand the ninety-day daily table

Then:

- The first thirty daily rows are shown

When:

- Page to the oldest dates

Then:

- The final thirty days are shown without another page

When:

- Apply an inclusive custom range, select a deck and navigate back

Then:

- Back restores the all-decks selection

When:

- Navigate forward and reload

Then:

- The deck and both custom range endpoints survive reload

When:

- Expand the custom daily counts

Then:

- Both endpoint dates appear in the inclusive range

<a id="playwright-study-history-12"></a>

### PLAYWRIGHT-STUDY-HISTORY-12 Distinguish cached results from complete history

カテゴリ: `render`

区分: 正常系

Given:

- cached history has the correct storage notice for anonymous=false
- cached history has the correct storage notice for anonymous=true
- The history subscription has delivered a cached completion for the selected identity

When:

- Display the available study history

Then:

- Loaded counts remain visible and the notice describes their actual storage scope

<a id="playwright-study-history-22"></a>

### PLAYWRIGHT-STUDY-HISTORY-22 An anonymous phone shows the numbers and the warning first

カテゴリ: `render`

区分: 正常系

Given:

- an anonymous history read from this browser on a 390x844 screen

When:

- Display the study history view.

Then:

- the totals, the chart and the storage warning are all on the first screen

<a id="playwright-study-history-24"></a>

### PLAYWRIGHT-STUDY-HISTORY-24 A phone shows both dates and both totals side by side

カテゴリ: `render`

区分: 正常系

Given:

- the study history on a 375x812 screen

When:

- Custom range is opened

Then:

- the dates share a row above a full-width Apply
- each total shows its label and number on one row

<a id="playwright-study-history-13"></a>

### PLAYWRIGHT-STUDY-HISTORY-13 Include both calendar dates and the selected deck

カテゴリ: `interaction`

区分: 正常系

Given:

- includes both local calendar dates across day, month, and year boundaries
- Both Decks have starts and completions inside and outside each chosen range

When:

- Apply `{start}` through `{end}`

Then:

- Totals, chart, recent sessions, and daily counts include only the requested dates

When:

- Select one Deck without changing the range

Then:

- A completion whose start precedes the range still contributes to that Deck

When:

- Restore the previous filter and move forward again through browser history

Then:

- The selected Deck and the explicit date range are restored together

Given:

- preserves local dates when September 6 has no midnight
- September 6 has no records and September 7 noon has one start and completion

When:

- Apply September 6 through September 7

Then:

- Both dates appear and the September 7 record is included

When:

- Apply September 5 through September 6

Then:

- The range stops before September 7 and retains exactly two local dates

<a id="playwright-study-history-14"></a>

### PLAYWRIGHT-STUDY-HISTORY-14 Discard late history results after a filter change

カテゴリ: `interaction`

区分: 正常系

Given:

- ignores results from the previous Deck after a filter change
- ignores results from the previous account after a filter change
- ignores results from the previous period after a filter change
- The previous history reads are still pending

When:

- Change the `{condition}` before the previous response arrives

Then:

- Pending history does not display the previous summary or chart

When:

- Deliver the current result, followed by the previous result

Then:

- Only the current result remains in every history display

<a id="playwright-study-history-15"></a>

### PLAYWRIGHT-STUDY-HISTORY-15 Refresh relative periods at midnight

カテゴリ: `interaction`

区分: 正常系

Given:

- midnight updates relative periods while preserving explicit dates custom=false
- midnight updates relative periods while preserving explicit dates custom=true
- The history range is displayed immediately before local midnight

When:

- The browser clock crosses local midnight

Then:

- The latest allowed date advances and only a relative range changes its results

Given:

- a device woken on a later day updates relative periods while preserving explicit dates custom=false
- a device woken on a later day updates relative periods while preserving explicit dates custom=true
- The history range is displayed at 22:00 and the device sleeps past midnight

When:

- The user returns to the page at 8:00 on the next day

Then:

- Only a relative range moves to the current date and changes its results

<a id="playwright-study-history-16"></a>

### PLAYWRIGHT-STUDY-HISTORY-16 Shows one completed run consistently across thirty daily counts

カテゴリ: `interaction`

区分: 正常系

Given:

- Today's completed study is the only record in a thirty-day period

When:

- Display study history with the daily table closed

Then:

- Totals, chart, and the recent completed run agree

When:

- Expand the daily counts

Then:

- Today contains one start and completion and each other date has zero

<a id="playwright-study-history-17"></a>

### PLAYWRIGHT-STUDY-HISTORY-17 Excludes abandoned study and deleted Decks from completion counts

カテゴリ: `render`

区分: 正常系

Given:

- An unfinished study was abandoned and a deleted Deck has a completed study record

When:

- Display the current period

Then:

- Only the visible Deck's start is counted and its recent run is abandoned

<a id="playwright-study-history-18"></a>

### PLAYWRIGHT-STUDY-HISTORY-18 Retry failures without partial totals

カテゴリ: `interaction`

区分: 異常系

Given:

- retries a partial failure without displaying a partial aggregate custom=false
- retries a partial failure without displaying a partial aggregate custom=true
- One history read succeeds and the other fails for the selected range

When:

- Observe the failed history read

Then:

- The partial success does not become a summary, chart, or recent-session list

When:

- Retry after the external read can return the complete result

Then:

- The selected period is retained and every display uses the complete latest result

<a id="playwright-study-history-19"></a>

### PLAYWRIGHT-STUDY-HISTORY-19 Keep the current period after an invalid date

カテゴリ: `interaction`

区分: 異常系

Given:

- retains the active range after missing start is submitted
- retains the active range after nonexistent date is submitted
- retains the active range after reversed dates is submitted
- retains the active range after future end is submitted
- A valid period and its completed history are displayed

When:

- Submit `{name}` as a custom range

Then:

- The validation error leaves the active URL and displayed results intact

<a id="playwright-study-history-20"></a>

### PLAYWRIGHT-STUDY-HISTORY-20 Recover from an invalid URL period

カテゴリ: `interaction`

区分: 異常系

Given:

- recovers from invalid URL range days=0
- recovers from invalid URL range days=unknown
- recovers from invalid URL range start=2026-07-01
- recovers from invalid URL range start=2026-02-30&end=2026-03-01
- recovers from invalid URL range start=2026-07-01&end=2026-06-30
- recovers from invalid URL range start=2026-07-01&end=2026-07-02
- The history URL specifies an invalid date range

When:

- Display the invalid requested period

Then:

- No replacement period is silently shown

When:

- Select a valid seven-day period

Then:

- The new URL, complete counts, and chart use the valid period

<a id="playwright-study-history-21"></a>

### PLAYWRIGHT-STUDY-HISTORY-21 Keeps unavailable Deck selection without displaying all history

カテゴリ: `render`

区分: 異常系

Given:

- History for an unavailable deck without a fallback to all history

When:

- Choose all decks and expand daily counts

Then:

- The all-decks history table opens

<a id="playwright-study-history-25"></a>

### PLAYWRIGHT-STUDY-HISTORY-25 Lists Decks by name after All decks

カテゴリ: `render`

区分: 正常系

Given:

- Three Decks whose saved order differs from their names, one of them selected for seven days

When:

- Display the Deck choices

Then:

- All decks comes first and the Decks follow by name
- The selected Deck and period stay selected

<a id="playwright-study-history-26"></a>

### PLAYWRIGHT-STUDY-HISTORY-26 Close and reopen the custom dates without changing the period

カテゴリ: `interaction`

区分: 正常系

Given:

- Custom range closes its dates and keeps the period custom=false
- Custom range closes its dates and keeps the period custom=true
- The custom dates are open for the applied period

When:

- Custom range is pressed

Then:

- The dates close and the applied period and its counts stay

When:

- Custom range is pressed again

Then:

- The dates of the applied period are shown again

<a id="playwright-study-history-27"></a>

### PLAYWRIGHT-STUDY-HISTORY-27 Opens the Deck of a recent session and returns to the same history

カテゴリ: `interaction`

区分: 正常系

Given:

- One Deck's history for seven days lists a completed session

When:

- The Deck name is activated with the keyboard

Then:

- The Card list of that Deck opens

When:

- The browser goes back

Then:

- The same Deck and period are still selected

<a id="playwright-study-history-28"></a>

### PLAYWRIGHT-STUDY-HISTORY-28 Tell the years apart on a chart that spans several years

カテゴリ: `render`

区分: 正常系

Given:

- names the years of a two-year chart on a narrow screen locale=en
- names the years of a two-year chart on a narrow screen locale=ja
- A 320x568 screen and a period of exactly two years that ends today

When:

- Display the chart

Then:

- Every date on the axis has its year and the dates fit in the chart
- Bars that cross New Year name both years and today's study stays in the last bar

<a id="playwright-study-history-29"></a>

### PLAYWRIGHT-STUDY-HISTORY-29 A phone at 200% text can read every total and daily count

カテゴリ: `interaction`

区分: 正常系

Given:

- the history on a 390x844 screen with the text size raised to 200%

Then:

- each total fits in its card

When:

- daily counts are opened and Tab is pressed

Then:

- the table can be scrolled with the keyboard

When:

- the table is scrolled to the right

Then:

- the heading and the counts of completed sessions are inside the screen

<a id="playwright-study-history-30"></a>

### PLAYWRIGHT-STUDY-HISTORY-30 Keep the reading position in the daily table at midnight

カテゴリ: `interaction`

区分: 正常系

Given:

- midnight keeps the open daily table, its page and focus custom=false
- midnight keeps the open daily table, its page and focus custom=true
- Days 31 to 60 of 90 are open with focus on Older dates immediately before local midnight

When:

- The browser clock crosses local midnight

Then:

- Only a relative range moves by one day, and the same page stays open with the focus

When:

- Another range is selected

Then:

- Its daily table starts closed

<a id="playwright-study-history-32"></a>

### PLAYWRIGHT-STUDY-HISTORY-32 A tap or the arrow keys show the dates and counts of a bar

カテゴリ: `interaction`

区分: 正常系

Given:

- a 90-day chart grouped by week that shows its newest bar

When:

- the bar before it is tapped

Then:

- its date range and both totals replace the newest ones

When:

- the left arrow key is pressed on the chosen bar

Then:

- the week before it is chosen and shown
