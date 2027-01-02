# Study Session Start Playwright Integration テスト仕様書

## 目的

Check study eligibility, tag selection, due times, restart and save failures. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-STUDY-SESSION-START-01 | interaction | 正常系 | [Handles start](#playwright-study-session-start-01) |
| PLAYWRIGHT-STUDY-SESSION-START-02 | render | 正常系 | [Explain why there are no eligible cards](#playwright-study-session-start-02) |
| PLAYWRIGHT-STUDY-SESSION-START-03 | interaction | 異常系 | [Handles start-retry](#playwright-study-session-start-03) |
| PLAYWRIGHT-STUDY-SESSION-START-04 | interaction | 正常系 | [Starts a filtered session capped by the learning limit](#playwright-study-session-start-04) |
| PLAYWRIGHT-STUDY-SESSION-START-05 | interaction | 正常系 | [Reevaluate cards, preferences and time at Start](#playwright-study-session-start-05) |
| PLAYWRIGHT-STUDY-SESSION-START-06 | interaction | 正常系 | [Applies review scheduling to the next study session](#playwright-study-session-start-06) |
| PLAYWRIGHT-STUDY-SESSION-START-07 | interaction | 正常系 | [Refresh the count at deadlines and when the page or data changes](#playwright-study-session-start-07) |
| PLAYWRIGHT-STUDY-SESSION-START-08 | interaction | 正常系 | [Keeps study and browsing tag filters independent](#playwright-study-session-start-08) |
| PLAYWRIGHT-STUDY-SESSION-START-09 | interaction | 正常系 | [Refuses to start the previous account's Deck](#playwright-study-session-start-09) |
| PLAYWRIGHT-STUDY-SESSION-START-10 | interaction | 正常系 | [Prevent duplicate starts and restarts during a save](#playwright-study-session-start-10) |
| PLAYWRIGHT-STUDY-SESSION-START-11 | interaction | 正常系 | [Starts a new first Card after Restart](#playwright-study-session-start-11) |
| PLAYWRIGHT-STUDY-SESSION-START-12 | interaction | 異常系 | [Retains previous progress after a failed Restart and permits retry](#playwright-study-session-start-12) |
| PLAYWRIGHT-STUDY-SESSION-START-13 | render | 異常系 | [Explain unreadable cards only in their own deck's study summary](#playwright-study-session-start-13) |
| PLAYWRIGHT-STUDY-SESSION-START-14 | interaction | 正常系 | [Autosaves a tag selected from expanded hidden choices](#playwright-study-session-start-14) |
| PLAYWRIGHT-STUDY-SESSION-START-15 | interaction | 正常系 | [Prevents creating a zero-candidate session](#playwright-study-session-start-15) |
| PLAYWRIGHT-STUDY-SESSION-START-16 | interaction | 正常系 | [Updates the open start screen across the public review minute](#playwright-study-session-start-16) |
| PLAYWRIGHT-STUDY-SESSION-START-17 | render | 正常系 | [Shows the current shared study options](#playwright-study-session-start-17) |
| PLAYWRIGHT-STUDY-SESSION-START-18 | interaction | 正常系 | [Updates the counts when an option changes before Start](#playwright-study-session-start-18) |
| PLAYWRIGHT-STUDY-SESSION-START-19 | interaction | 正常系 | [Starts with the changed options and shows them in Settings](#playwright-study-session-start-19) |
| PLAYWRIGHT-STUDY-SESSION-START-20 | render | 正常系 | [Explains the limit when Maximum cards limits the matching cards](#playwright-study-session-start-20) |
| PLAYWRIGHT-STUDY-SESSION-START-21 | interaction | 正常系 | [Keep options reachable and Start visible at 320 pixels](#playwright-study-session-start-21) |
| PLAYWRIGHT-STUDY-SESSION-START-22 | interaction | 正常系 | [Keep the limit and Start visible at double text size](#playwright-study-session-start-22) |
| PLAYWRIGHT-STUDY-SESSION-START-23 | render | 正常系 | [Shows a concise Japanese count on one line at desktop width](#playwright-study-session-start-23) |
| PLAYWRIGHT-STUDY-SESSION-START-24 | interaction | 正常系 | [Shows options below the closed tags and opens tags without starting](#playwright-study-session-start-24) |
| PLAYWRIGHT-STUDY-SESSION-START-25 | interaction | 正常系 | [Clears the tag filter that leaves no card and starts](#playwright-study-session-start-25) |
| PLAYWRIGHT-STUDY-SESSION-START-47 | interaction | 正常系 | [Explain the cards that the review schedule leaves out while others are ready](#playwright-study-session-start-47) |
| PLAYWRIGHT-STUDY-SESSION-START-49 | interaction | 正常系 | [Explains that another deck's start is still being saved](#playwright-study-session-start-49) |
| PLAYWRIGHT-STUDY-SESSION-START-46 | interaction | 正常系 | [Shows focus and the chosen options in forced colors](#playwright-study-session-start-46) |
| PLAYWRIGHT-STUDY-SESSION-START-48 | interaction | 正常系 | [Keep the focused study tag visible on a short screen](#playwright-study-session-start-48) |
| PLAYWRIGHT-STUDY-SESSION-START-50 | interaction | 異常系 | [Explain a selection that is too large for one session and let the user lower it](#playwright-study-session-start-50) |

<a id="playwright-study-session-start-01"></a>

### PLAYWRIGHT-STUDY-SESSION-START-01 Handles start

カテゴリ: `interaction`

区分: 正常系

Given:

- selected deck and configured start result

When:

- start the selected deck if cards match

Then:

- start uses the selected deck or explains the result

<a id="playwright-study-session-start-02"></a>

### PLAYWRIGHT-STUDY-SESSION-START-02 Explain why there are no eligible cards

カテゴリ: `render`

区分: 正常系

Given:

- prevents an empty filtered session from starting
- A deck whose saved study filters match no cards

When:

- Open study settings

Then:

- Starting an empty session is disabled and creates no session

Given:

- explains no cards in en
- explains review schedule in en
- explains review schedule in ja
- No study filter and `{reason}` leaves no card to study

When:

- Open Study Start

Then:

- The summary names the whole reason without Clear filters and Start stays disabled

Given:

- handles no-matches
- selected deck and configured start result

When:

- start the selected deck if cards match

Then:

- start uses the selected deck or explains the result

<a id="playwright-study-session-start-03"></a>

### PLAYWRIGHT-STUDY-SESSION-START-03 Handles start-retry

カテゴリ: `interaction`

区分: 異常系

Given:

- selected deck and configured start result

When:

- start the selected deck if cards match

Then:

- start uses the selected deck or explains the result

<a id="playwright-study-session-start-04"></a>

### PLAYWRIGHT-STUDY-SESSION-START-04 Starts a filtered session capped by the learning limit

カテゴリ: `interaction`

区分: 正常系

Given:

- A deck with eligible and excluded cards under saved study filters
- Study uses the iteration learning limit and matching cards

When:

- Open study settings for that learning limit

Then:

- The eligible session count respects the limit

When:

- Start the filtered session

Then:

- Only matching cards within the limit enter the saved session

<a id="playwright-study-session-start-05"></a>

### PLAYWRIGHT-STUDY-SESSION-START-05 Reevaluate cards, preferences and time at Start

カテゴリ: `interaction`

区分: 正常系

Given:

- selects current cards when Start is activated
- selects current preferences when Start is activated
- selects current time when Start is activated
- an open start screen whose candidates change before activation

When:

- activate Start with the currently selected filter

Then:

- the saved order and first visible prompt use current inputs

<a id="playwright-study-session-start-06"></a>

### PLAYWRIGHT-STUDY-SESSION-START-06 Applies review scheduling to the next study session

カテゴリ: `interaction`

区分: 正常系

Given:

- applies review scheduling to the next study session
- Review scheduling is disabled for a deck with due, future and new cards

When:

- Enable respect for the review schedule

Then:

- The enabled preference saves automatically

When:

- Reload settings

Then:

- Review scheduling remains enabled

When:

- Start the next study session

Then:

- Only due and unscheduled cards enter the session

Given:

- shuffles every candidate before applying the maximum
- Review scheduling is off, shuffle is on, and the maximum is one of three cards

When:

- Start the study session

Then:

- The session holds a card that the normal order would have cut off

<a id="playwright-study-session-start-07"></a>

### PLAYWRIGHT-STUDY-SESSION-START-07 Refresh the count at deadlines and when the page or data changes

カテゴリ: `interaction`

区分: 正常系

Given:

- refreshes deadlines and changed inputs for anonymous
- refreshes deadlines and changed inputs for regular
- a fixed clock and a future review alongside one new Card

When:

- the review deadline arrives without leaving the screen

Then:

- the due Card returns to the candidate count

When:

- the wall clock moves backwards and the page regains focus

Then:

- eligibility is recalculated at the earlier current time

When:

- the clock moves forwards and the page becomes visible again

Then:

- current-time eligibility is restored

When:

- Cards and the review-schedule setting change

Then:

- the new future-only result is disabled

When:

- turn off respect for review dates

Then:

- the future Card is included immediately

<a id="playwright-study-session-start-08"></a>

### PLAYWRIGHT-STUDY-SESSION-START-08 Keeps study and browsing tag filters independent

カテゴリ: `interaction`

区分: 正常系

Given:

- study selects A while browsing selects B

When:

- inspect the study candidates and navigate to the Card list

Then:

- the list uses B and both saved filters remain independent

When:

- open Deck browsing

Then:

- browsing begins with the B-filtered Card without overwriting study tags

<a id="playwright-study-session-start-09"></a>

### PLAYWRIGHT-STUDY-SESSION-START-09 Refuses to start the previous account's Deck

カテゴリ: `interaction`

区分: 正常系

Given:

- a start screen followed by an account change

When:

- attempt Start after the identity changes

Then:

- no session for the previous owner is saved or entered

<a id="playwright-study-session-start-10"></a>

### PLAYWRIGHT-STUDY-SESSION-START-10 Prevent duplicate starts and restarts during a save

カテゴリ: `interaction`

区分: 正常系

Given:

- locks selection and repeated start-pending
- locks selection and repeated start-restart-pending
- starting saves are held pending

When:

- activate Start and repeat its keyboard shortcut while waiting

Then:

- selection and options are disabled and a second session is not created

When:

- the pending save succeeds

Then:

- navigation starts from the new session's first front

<a id="playwright-study-session-start-11"></a>

### PLAYWRIGHT-STUDY-SESSION-START-11 Starts a new first Card after Restart

カテゴリ: `interaction`

区分: 正常系

Given:

- Restart opens Start for a Deck previously at its third Card

When:

- begin a new session

Then:

- its first front replaces the previous continuation position

<a id="playwright-study-session-start-12"></a>

### PLAYWRIGHT-STUDY-SESSION-START-12 Retains previous progress after a failed Restart and permits retry

カテゴリ: `interaction`

区分: 異常系

Given:

- an existing third-Card session whose first restart save fails

When:

- attempt the new session

Then:

- failure is announced and the complete prior order and position remain

When:

- retry Start

Then:

- the successful new session begins from its first front

<a id="playwright-study-session-start-13"></a>

### PLAYWRIGHT-STUDY-SESSION-START-13 Explain unreadable cards only in their own deck's study summary

カテゴリ: `render`

区分: 異常系

Given:

- shows an unreadable card count of 1 in this deck's summary
- shows an unreadable card count of 2 in this deck's summary
- one or two saved Cards in this Deck have unreadable study data

When:

- render the study-start summary

Then:

- the summary names its unreadable Card count and disables Start without a normal empty-result explanation

Given:

- retains this deck's next review for an unreadable card with scope other-deck
- retains this deck's next review for an unreadable card with scope other-owner
- retains this deck's next review for an unreadable card with scope unknown
- this Deck has one future review and unreadable data belongs to another Deck, another owner, or an unknown Deck

When:

- read this Deck's study-start summary

Then:

- its next review remains visible while only the global warning describes the unrelated unreadable Card

<a id="playwright-study-session-start-14"></a>

### PLAYWRIGHT-STUDY-SESSION-START-14 Autosaves a tag selected from expanded hidden choices

カテゴリ: `interaction`

区分: 正常系

Given:

- twenty tag choices with the target initially collapsed

When:

- expand the additional tags and select the target

Then:

- selection and one candidate appear and the Deck filter is saved without a Save action

<a id="playwright-study-session-start-15"></a>

### PLAYWRIGHT-STUDY-SESSION-START-15 Prevents creating a zero-candidate session

カテゴリ: `interaction`

区分: 正常系

Given:

- existing Cards have no matching study tags

When:

- attempt the disabled Start through its keyboard shortcut

Then:

- Start remains disabled with no new session or navigation

<a id="playwright-study-session-start-16"></a>

### PLAYWRIGHT-STUDY-SESSION-START-16 Updates the open start screen across the public review minute

カテゴリ: `interaction`

区分: 正常系

Given:

- an anonymous deck has one Easy-rated card and one unstudied card

When:

- the clock is one minute before the public review minute and the screen receives focus

Then:

- the reviewed card remains excluded

When:

- two minutes pass while the start screen remains open

Then:

- both cards can start and the due card is first

<a id="playwright-study-session-start-17"></a>

### PLAYWRIGHT-STUDY-SESSION-START-17 Shows the current shared study options

カテゴリ: `render`

区分: 正常系

Given:

- Shuffle is on, Maximum cards is 2 and the review schedule is off

When:

- Open Study Start

Then:

- Study options show each current value and that they apply to every deck

<a id="playwright-study-session-start-18"></a>

### PLAYWRIGHT-STUDY-SESSION-START-18 Updates the counts when an option changes before Start

カテゴリ: `interaction`

区分: 正常系

Given:

- Three cards match, one of them is scheduled for the future, and Maximum cards is 10

When:

- Turn on Respect review schedule

Then:

- The future card leaves the counts

When:

- Lower Maximum cards to 1

Then:

- The session count follows the maximum and no session has started

<a id="playwright-study-session-start-19"></a>

### PLAYWRIGHT-STUDY-SESSION-START-19 Starts with the changed options and shows them in Settings

カテゴリ: `interaction`

区分: 正常系

Given:

- Study Start with every option at its fixture default

When:

- Turn on Shuffle and Respect review schedule, set Maximum cards to 1, and Start

Then:

- The session holds only the oldest due card

When:

- Open Settings

Then:

- Settings shows the same option values

<a id="playwright-study-session-start-20"></a>

### PLAYWRIGHT-STUDY-SESSION-START-20 Explains the limit when Maximum cards limits the matching cards

カテゴリ: `render`

区分: 正常系

Given:

- Three cards match the filter and Maximum cards is 2

When:

- Open Study Start

Then:

- The summary names the limit instead of only the matching count

<a id="playwright-study-session-start-21"></a>

### PLAYWRIGHT-STUDY-SESSION-START-21 Keep options reachable and Start visible at 320 pixels

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps the options reachable and Start visible at 320 pixels
- A 320 by 568 viewport and a session limited to 2 of 3 matching cards

When:

- Scroll the page to its end with the mouse wheel

Then:

- Every option is on screen above the fixed session summary and Start stays visible

When:

- Turn on Respect review schedule

Then:

- The option changes and Start stays visible

Given:

- shows the whole Japanese limit message and Start at 320 pixels
- A 320 by 568 viewport in Japanese and a session limited to 2 of 3 matching cards

When:

- Open Study Start

Then:

- The long limit message is not clipped and Start is visible

<a id="playwright-study-session-start-22"></a>

### PLAYWRIGHT-STUDY-SESSION-START-22 Keep the limit and Start visible at double text size

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps the capped summary readable at 200% text in en
- keeps the capped summary readable at 200% text in ja
- A 390 by 844 screen with 11 matching cards capped at 10

When:

- Increase the text size to 200%

Then:

- The full limit and single-line Start fit within a compact summary on screen

When:

- Scroll to the last study option

Then:

- The last option is reachable above the summary and Start remains visible

When:

- Turn on Respect review schedule

Then:

- The switch turns on and Start stays on screen

<a id="playwright-study-session-start-23"></a>

### PLAYWRIGHT-STUDY-SESSION-START-23 Shows a concise Japanese count on one line at desktop width

カテゴリ: `render`

区分: 正常系

Given:

- A Japanese 1280 by 800 screen with 11 matching cards capped at 10

When:

- Open Study Start

Then:

- The visible count is concise and unwrapped while its accessible name remains descriptive

<a id="playwright-study-session-start-24"></a>

### PLAYWRIGHT-STUDY-SESSION-START-24 Shows options below the closed tags and opens tags without starting

カテゴリ: `interaction`

区分: 正常系

Given:

- A 375 by 812 screen and a deck with one selected study tag

When:

- Study Start is viewed without any input

Then:

- The closed tags show their count and the first options sit above the summary

When:

- Open the tags with Enter

Then:

- The selected tag is shown and no session has started

<a id="playwright-study-session-start-25"></a>

### PLAYWRIGHT-STUDY-SESSION-START-25 Clears the tag filter that leaves no card and starts

カテゴリ: `interaction`

区分: 正常系

Given:

- A 320 by 568 viewport and a deck whose saved study tag matches no cards

When:

- Press Clear filters with the keyboard

Then:

- No tag stays selected, focus is on the tags, every card can be started and the button is gone

When:

- Start the session

Then:

- The session holds every card of the deck

<a id="playwright-study-session-start-47"></a>

### PLAYWRIGHT-STUDY-SESSION-START-47 Explain the cards that the review schedule leaves out while others are ready

カテゴリ: `interaction`

区分: 正常系

Given:

- shows how many cards wait and the next review in en
- shows how many cards wait and the next review in ja
- A 320 by 568 viewport, no tag filter, and 3 of 5 cards waiting for their review time

When:

- Open Study Start

Then:

- The whole message gives the waiting count and the earliest review, and Start offers the 2 ready cards

Given:

- counts only waiting cards that match the tags and the schedule option
- 2 ready cards and 3 waiting cards, of which 1 ready and 1 waiting card have the tag verb

When:

- Select the tag verb

Then:

- Only the waiting card with that tag is counted and dated

When:

- Clear the tag and turn off Respect review schedule

Then:

- No waiting card is mentioned and all 5 cards can be started

When:

- Turn on Respect review schedule and lower Maximum cards to 1

Then:

- The message explains the limit, which decides how many cards start

<a id="playwright-study-session-start-49"></a>

### PLAYWRIGHT-STUDY-SESSION-START-49 Explains that another deck's start is still being saved

カテゴリ: `interaction`

区分: 正常系

Given:

- the save of a started session is held and its page is left

When:

- another deck's start screen opens and Enter is pressed

Then:

- Start is disabled with the reason and no other session is created

When:

- the held save succeeds

Then:

- the same page offers Start again without the reason

When:

- Start is pressed and its save succeeds

Then:

- the other deck's session opens

<a id="playwright-study-session-start-46"></a>

### PLAYWRIGHT-STUDY-SESSION-START-46 Shows focus and the chosen options in forced colors

カテゴリ: `interaction`

区分: 正常系

Given:

- the system's high contrast colors, Any selected and the review schedule off

When:

- the keyboard selects All

Then:

- All shows a focus outline

When:

- the keyboard turns the review schedule on

Then:

- the switch shows a focus outline and only All keeps a visible edge

When:

- focus leaves the switch

Then:

- the switch still looks different from when it was off

<a id="playwright-study-session-start-48"></a>

### PLAYWRIGHT-STUDY-SESSION-START-48 Keep the focused study tag visible on a short screen

カテゴリ: `interaction`

区分: 正常系

Given:

- a deck with 38 tags on a tall phone screen, where Start stays at the bottom

When:

- the screen becomes short and the keyboard opens every tag

Then:

- the first added tag has focus and nothing covers it

When:

- Tab moves to the next tag

Then:

- that tag has focus and nothing covers it

When:

- Tab moves to Show fewer tags

Then:

- the focused button is on screen above the session summary

When:

- Shift+Tab moves back to the last tag and Space selects it

Then:

- that tag is selected and its card can be started after scrolling

<a id="playwright-study-session-start-50"></a>

### PLAYWRIGHT-STUDY-SESSION-START-50 Explain a selection that is too large for one session and let the user lower it

カテゴリ: `interaction`

区分: 異常系

Given:

- 25,001 matching cards with no maximum

When:

- attempt Start

Then:

- the limit and both ways to meet it are explained, and the selection stays without a save

When:

- set Maximum cards to 1 and start

Then:

- the first card is studied
