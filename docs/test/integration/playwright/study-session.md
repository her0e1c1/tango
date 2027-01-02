# Study Session Playwright Integration テスト仕様書

## 目的

Check reading and grading cards, control visibility, shortcuts and progress while saving. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-STUDY-CONTROLS-01 | interaction | 正常系 | [Plays the fourth card and supports Enter playback](#playwright-study-controls-01) |
| PLAYWRIGHT-STUDY-CONTROLS-02 | interaction | 正常系 | [Skips without a recall grade](#playwright-study-controls-02) |
| PLAYWRIGHT-STUDY-CONTROLS-03 | interaction | 正常系 | [Plays the fourth card and supports Enter playback](#playwright-study-controls-03) |
| PLAYWRIGHT-STUDY-CONTROLS-04 | interaction | 正常系 | [Keeps slider, progress and card aligned](#playwright-study-controls-04) |
| PLAYWRIGHT-STUDY-CONTROLS-05 | interaction | 正常系 | [Omits disabled directions from Tab navigation](#playwright-study-controls-05) |
| PLAYWRIGHT-STUDY-CONTROLS-06 | interaction | 正常系 | [Runs the configured direction once with Enter](#playwright-study-controls-06) |
| PLAYWRIGHT-STUDY-CONTROLS-07 | interaction | 正常系 | [Contains help focus and returns it on Escape help](#playwright-study-controls-07) |
| PLAYWRIGHT-STUDY-CONTROLS-08 | interaction | 正常系 | [Contains help focus and returns it on Escape help](#playwright-study-controls-08) |
| PLAYWRIGHT-STUDY-CONTROLS-09 | interaction | 正常系 | [Preserves modal focus through background notification changes help](#playwright-study-controls-09) |
| PLAYWRIGHT-STUDY-CONTROLS-10 | interaction | 正常系 | [Preserves modal focus through background notification changes help](#playwright-study-controls-10) |
| PLAYWRIGHT-STUDY-SESSION-01 | interaction | 正常系 | [Reveals and rates the first card, then completes the last](#playwright-study-session-01) |
| PLAYWRIGHT-STUDY-SESSION-02 | interaction | 正常系 | [Reveals and rates the first card, then completes the last](#playwright-study-session-02) |
| PLAYWRIGHT-STUDY-SESSION-03 | interaction | 異常系 | [Reports an unsuccessful answer without completing](#playwright-study-session-03) |
| PLAYWRIGHT-STUDY-SESSION-04 | interaction | 正常系 | [Updates direction names without moving focus or answering](#playwright-study-session-04) |
| PLAYWRIGHT-STUDY-SESSION-05 | interaction | 正常系 | [Advance once on an upward primary drag](#playwright-study-session-05) |
| PLAYWRIGHT-STUDY-SESSION-06 | interaction | 正常系 | [Ignores non-primary mouse drags](#playwright-study-session-06) |
| PLAYWRIGHT-STUDY-SESSION-07 | interaction | 正常系 | [Shows configured Study controls without changing the active session](#playwright-study-session-07) |
| PLAYWRIGHT-STUDY-SESSION-08 | interaction | 正常系 | [Scrolls the entire front without gesture actions or accidental exit](#playwright-study-session-08) |
| PLAYWRIGHT-STUDY-SESSION-09 | interaction | 正常系 | [Toggles playback and swipe controls only on fresh presses](#playwright-study-session-09) |
| PLAYWRIGHT-STUDY-SESSION-10 | interaction | 正常系 | [Confines input and notification focus to Help](#playwright-study-session-10) |
| PLAYWRIGHT-STUDY-SESSION-11 | interaction | 正常系 | [Allows touch scrolling and pinch enlargement without card actions](#playwright-study-session-11) |
| PLAYWRIGHT-STUDY-SESSION-12 | interaction | 正常系 | [Toggles and persists the Study Help button](#playwright-study-session-12) |
| PLAYWRIGHT-STUDY-SESSION-13 | interaction | 正常系 | [Exits view mode with a tap or Enter before flipping the card](#playwright-study-session-13) |
| PLAYWRIGHT-STUDY-SESSION-14 | interaction | 正常系 | [Keeps button actions and autoplay available in view mode](#playwright-study-session-14) |
| PLAYWRIGHT-STUDY-SESSION-15 | interaction | 正常系 | [Shares and persists view mode across Study and Deck viewing](#playwright-study-session-15) |
| PLAYWRIGHT-STUDY-SESSION-16 | interaction | 正常系 | [Keeps long text and all controls reachable on a short viewport](#playwright-study-session-16) |
| PLAYWRIGHT-STUDY-SESSION-17 | interaction | 正常系 | [Match button labels and Help to directional actions](#playwright-study-session-17) |
| PLAYWRIGHT-STUDY-SESSION-18 | interaction | 正常系 | [Do not rate the next card on a held key](#playwright-study-session-18) |
| PLAYWRIGHT-STUDY-SESSION-19 | interaction | 正常系 | [Ignore modified study shortcuts](#playwright-study-session-19) |
| PLAYWRIGHT-STUDY-SESSION-20 | interaction | 正常系 | [Reset scroll position on card, side and mode changes](#playwright-study-session-20) |
| PLAYWRIGHT-STUDY-SESSION-21 | interaction | 正常系 | [Distinguish revealing, tapping and text selection](#playwright-study-session-21) |
| PLAYWRIGHT-STUDY-SESSION-22 | interaction | 正常系 | [Keep long answers readable above narrow controls](#playwright-study-session-22) |
| PLAYWRIGHT-STUDY-SESSION-23 | interaction | 正常系 | [Trigger only the assigned action on each answer overlay](#playwright-study-session-23) |
| PLAYWRIGHT-STUDY-SESSION-24 | interaction | 正常系 | [Prevents returning to previous Cards through study controls](#playwright-study-session-24) |
| PLAYWRIGHT-STUDY-SESSION-25 | interaction | 正常系 | [Match directional grades across input methods](#playwright-study-session-25) |
| PLAYWRIGHT-STUDY-SESSION-26 | interaction | 正常系 | [Preserve answers and memory during non-rating actions](#playwright-study-session-26) |
| PLAYWRIGHT-STUDY-SESSION-27 | interaction | 正常系 | [Block conflicting actions during a pending save](#playwright-study-session-27) |
| PLAYWRIGHT-STUDY-SESSION-28 | interaction | 正常系 | [Ignore stale session completions](#playwright-study-session-28) |
| PLAYWRIGHT-STUDY-SESSION-29 | interaction | 正常系 | [Returns to Decks after explicit session abandonment](#playwright-study-session-29) |
| PLAYWRIGHT-STUDY-SESSION-30 | interaction | 異常系 | [Continues after a partial answer-history failure](#playwright-study-session-30) |
| PLAYWRIGHT-STUDY-SESSION-31 | interaction | 異常系 | [Preserves the next operation through a late anonymous diagnostic](#playwright-study-session-31) |
| PLAYWRIGHT-STUDY-SESSION-32 | interaction | 異常系 | [Displays a restored position after saving memory and history](#playwright-study-session-32) |
| PLAYWRIGHT-STUDY-SESSION-33 | interaction | 正常系 | [Report total cards on completion regardless of answer count](#playwright-study-session-33) |
| PLAYWRIGHT-STUDY-SESSION-34 | interaction | 正常系 | [Retains the direct study URL during loading and displays late progress](#playwright-study-session-34) |
| PLAYWRIGHT-STUDY-SESSION-35 | interaction | 正常系 | [Disables zero-interval autoplay while preserving manual learning](#playwright-study-session-35) |
| PLAYWRIGHT-STUDY-SESSION-36 | interaction | 正常系 | [Restoring a positive interval preserves the active study session and playback preferences](#playwright-study-session-36) |
| PLAYWRIGHT-STUDY-SESSION-37 | interaction | 異常系 | [Keeps recovery guidance and every study control inside a mobile viewport](#playwright-study-session-37) |
| PLAYWRIGHT-STUDY-SESSION-38 | interaction | 異常系 | [Release the interaction lock on failure before rollback](#playwright-study-session-38) |
| PLAYWRIGHT-STUDY-SESSION-39 | interaction | 異常系 | [Explains an absent session and displays late session delivery](#playwright-study-session-39) |
| PLAYWRIGHT-STUDY-SESSION-40 | interaction | 正常系 | [Ignore modified right and accept ordinary right once](#playwright-study-session-40) |
| PLAYWRIGHT-STUDY-SESSION-41 | interaction | 異常系 | [Rejects answers for the prior identity after an account change](#playwright-study-session-41) |
| PLAYWRIGHT-STUDY-CONTROLS-11 | interaction | 正常系 | [Component requests playback once and updates pressed state](#playwright-study-controls-11) |
| PLAYWRIGHT-STUDY-CONTROLS-12 | interaction | 正常系 | [Component requests playback once with Enter](#playwright-study-controls-12) |
| PLAYWRIGHT-STUDY-CONTROLS-13 | interaction | 正常系 | [Component emits a numeric position](#playwright-study-controls-13) |
| PLAYWRIGHT-STUDY-CONTROLS-14 | interaction | 正常系 | [Component handles directions keyboard activation](#playwright-study-controls-14) |
| PLAYWRIGHT-STUDY-CONTROLS-15 | interaction | 正常系 | [Component handles directions keyboard activation](#playwright-study-controls-15) |
| PLAYWRIGHT-STUDY-CONTROLS-16 | interaction | 正常系 | [Component requests Skip exactly once](#playwright-study-controls-16) |
| PLAYWRIGHT-STUDY-SESSION-42 | interaction | 正常系 | [Shows right-direction feedback and expires it within two seconds](#playwright-study-session-42) |
| PLAYWRIGHT-STUDY-SESSION-43 | interaction | 正常系 | [Rates Good from the answer and advances to the next card front](#playwright-study-session-43) |
| PLAYWRIGHT-STUDY-SESSION-44 | interaction | 異常系 | [Ignores taps beside the answer dock instead of running answer overlays](#playwright-study-session-44) |
| PLAYWRIGHT-STUDY-SESSION-45 | interaction | 正常系 | [Shows each rating's interval and saves the previewed review interval](#playwright-study-session-45) |
| PLAYWRIGHT-STUDY-SESSION-46 | render | 正常系 | [Shows no interval for directions that do not rate](#playwright-study-session-46) |
| PLAYWRIGHT-STUDY-SESSION-47 | render | 正常系 | [Shows no interval when the session ignores the review schedule](#playwright-study-session-47) |
| PLAYWRIGHT-STUDY-SESSION-48 | render | 正常系 | [Localize review intervals from minutes through years](#playwright-study-session-48) |
| PLAYWRIGHT-STUDY-SESSION-49 | render | 正常系 | [Keep grades, intervals and answers visible on narrow screens](#playwright-study-session-49) |
| PLAYWRIGHT-STUDY-SESSION-50 | interaction | 異常系 | [Keeps the intervals and saves a rating when the shown card was rated on a later UTC day](#playwright-study-session-50) |
| PLAYWRIGHT-STUDY-SESSION-51 | interaction | 正常系 | [Refreshes rating intervals when the days counted since the last review increase](#playwright-study-session-51) |
| PLAYWRIGHT-STUDY-SESSION-52 | interaction | 正常系 | [Shows what remains and opens Study Start for the same deck by keyboard](#playwright-study-session-52) |
| PLAYWRIGHT-STUDY-SESSION-53 | interaction | 正常系 | [Updates the remaining counts when a card becomes due on the open screen](#playwright-study-session-53) |
| PLAYWRIGHT-STUDY-SESSION-54 | interaction | 正常系 | [Says nothing remains and offers only the way back](#playwright-study-session-54) |
| PLAYWRIGHT-STUDY-SESSION-55 | interaction | 正常系 | [Offers Study Start without counts when the schedule is off](#playwright-study-session-55) |
| PLAYWRIGHT-STUDY-SESSION-56 | interaction | 正常系 | [Read a long front without advancing on scroll](#playwright-study-session-56) |
| PLAYWRIGHT-STUDY-SESSION-57 | interaction | 正常系 | [Rates a one-line front with up and down touch swipes at 844x390](#playwright-study-session-57) |
| PLAYWRIGHT-STUDY-SESSION-58 | interaction | 正常系 | [Keeps long Japanese captions, saving, and every control in one row at 568x320](#playwright-study-session-58) |
| PLAYWRIGHT-STUDY-SESSION-59 | interaction | 正常系 | [Reveal the answer with a visible front control](#playwright-study-session-59) |
| PLAYWRIGHT-STUDY-SESSION-60 | interaction | 正常系 | [Preserve Space after revealing the answer](#playwright-study-session-60) |
| PLAYWRIGHT-STUDY-SESSION-61 | interaction | 正常系 | [Hides and restores the Back button through card actions](#playwright-study-session-61) |
| PLAYWRIGHT-STUDY-SESSION-62 | interaction | 正常系 | [Moves the position without rating a Card on repeated progress slider keys](#playwright-study-session-62) |
| PLAYWRIGHT-STUDY-SESSION-63 | interaction | 正常系 | [Counts every rating of a resumed session without skipped cards](#playwright-study-session-63) |
| PLAYWRIGHT-STUDY-SESSION-64 | interaction | 異常系 | [Keeps the next actions when the answers cannot be read](#playwright-study-session-64) |
| PLAYWRIGHT-STUDY-SESSION-65 | interaction | 正常系 | [Hide the next answer when a session update changes the Card](#playwright-study-session-65) |
| PLAYWRIGHT-STUDY-SESSION-66 | interaction | 正常系 | [Leaves the next answer to the learner while a rating saves](#playwright-study-session-66) |
| PLAYWRIGHT-STUDY-SESSION-67 | interaction | 正常系 | [Cancels a touch swipe that returns to its start](#playwright-study-session-67) |
| PLAYWRIGHT-STUDY-SESSION-68 | interaction | 正常系 | [Shows the next review time until it arrives](#playwright-study-session-68) |
| PLAYWRIGHT-STUDY-SESSION-69 | interaction | 異常系 | [Offers a way out when the Deck does not exist](#playwright-study-session-69) |
| PLAYWRIGHT-STUDY-SESSION-70 | interaction | 正常系 | [Keep the same card after pressing Show answer twice](#playwright-study-session-70) |
| PLAYWRIGHT-STUDY-SESSION-71 | interaction | 正常系 | [Returns to the deck list while the last answer is pending](#playwright-study-session-71) |
| PLAYWRIGHT-STUDY-SESSION-72 | interaction | 正常系 | [Rate the shown answer once with a number key](#playwright-study-session-72) |
| PLAYWRIGHT-STUDY-SESSION-73 | interaction | 正常系 | [Ignores number keys until the answer is shown](#playwright-study-session-73) |
| PLAYWRIGHT-STUDY-SESSION-74 | render | 正常系 | [List the number keys in Help](#playwright-study-session-74) |
| PLAYWRIGHT-STUDY-SESSION-75 | interaction | 正常系 | [Follow links in the Study answer without returning to the front](#playwright-study-session-75) |
| PLAYWRIGHT-STUDY-SESSION-77 | interaction | 正常系 | [Scrolls a long front with the up and down arrow keys without rating it](#playwright-study-session-77) |
| PLAYWRIGHT-STUDY-CONTROLS-27 | interaction | 正常系 | [Pauses autoplay while the page is hidden and resumes a full interval](#playwright-study-controls-27) |
| PLAYWRIGHT-STUDY-CONTROLS-28 | interaction | 異常系 | [Stops autoplay after a failed move until Play is pressed again](#playwright-study-controls-28) |
| PLAYWRIGHT-STUDY-SESSION-78 | render | 正常系 | [Keep the rating buttons apart with large text](#playwright-study-session-78) |

<a id="playwright-study-controls-01"></a>

### PLAYWRIGHT-STUDY-CONTROLS-01 Plays the fourth card and supports Enter playback

カテゴリ: `interaction`

区分: 正常系

Given:

- fourth of twenty-four cards and paused playback

When:

- select Play

Then:

- playback can be paused and restarted with Enter

<a id="playwright-study-controls-02"></a>

### PLAYWRIGHT-STUDY-CONTROLS-02 Skips without a recall grade

カテゴリ: `interaction`

区分: 正常系

Given:

- a ready session and Skip control

When:

- Skip the first card

Then:

- the second card is aligned with progress and no rating exists

<a id="playwright-study-controls-03"></a>

### PLAYWRIGHT-STUDY-CONTROLS-03 Plays the fourth card and supports Enter playback

カテゴリ: `interaction`

区分: 正常系

Given:

- fourth of twenty-four cards and paused playback

When:

- select Play

Then:

- playback can be paused and restarted with Enter

<a id="playwright-study-controls-04"></a>

### PLAYWRIGHT-STUDY-CONTROLS-04 Keeps slider, progress and card aligned

カテゴリ: `interaction`

区分: 正常系

Given:

- the first of five cards

When:

- select position two

Then:

- the third card and all progress displays agree

<a id="playwright-study-controls-05"></a>

### PLAYWRIGHT-STUDY-CONTROLS-05 Omits disabled directions from Tab navigation

カテゴリ: `interaction`

区分: 正常系

Given:

- disabled left action

When:

- attempt left then Tab from the card

Then:

- the next enabled direction receives focus

<a id="playwright-study-controls-06"></a>

### PLAYWRIGHT-STUDY-CONTROLS-06 Runs the configured direction once with Enter

カテゴリ: `interaction`

区分: 正常系

Given:

- left is Skip and focused

When:

- press Enter

Then:

- one card is skipped

<a id="playwright-study-controls-07"></a>

### PLAYWRIGHT-STUDY-CONTROLS-07 Contains help focus and returns it on Escape help

カテゴリ: `interaction`

区分: 正常系

Given:

- help is closed and a Good action is configured

When:

- open help

Then:

- named and described modal traps focus and restores its trigger

<a id="playwright-study-controls-08"></a>

### PLAYWRIGHT-STUDY-CONTROLS-08 Contains help focus and returns it on Escape help

カテゴリ: `interaction`

区分: 正常系

Given:

- help is closed and a Good action is configured

When:

- open help

Then:

- named and described modal traps focus and restores its trigger

<a id="playwright-study-controls-09"></a>

### PLAYWRIGHT-STUDY-CONTROLS-09 Preserves modal focus through background notification changes help

カテゴリ: `interaction`

区分: 正常系

Given:

- a persistent dismissible notification

When:

- open help and dismiss notification from the external boundary

Then:

- focus stays inside help and notification interaction returns after close

<a id="playwright-study-controls-10"></a>

### PLAYWRIGHT-STUDY-CONTROLS-10 Preserves modal focus through background notification changes help

カテゴリ: `interaction`

区分: 正常系

Given:

- a persistent dismissible notification

When:

- open help and dismiss notification from the external boundary

Then:

- focus stays inside help and notification interaction returns after close

<a id="playwright-study-session-01"></a>

### PLAYWRIGHT-STUDY-SESSION-01 Reveals and rates the first card, then completes the last

カテゴリ: `interaction`

区分: 正常系

Given:

- a two-card session with successful saving

When:

- reveal the first answer and rate Good

Then:

- the second card and progress are aligned

When:

- reveal and rate the last card

Then:

- completion receives focus and no phantom next card exists

<a id="playwright-study-session-02"></a>

### PLAYWRIGHT-STUDY-SESSION-02 Reveals and rates the first card, then completes the last

カテゴリ: `interaction`

区分: 正常系

Given:

- a two-card session with successful saving

When:

- reveal the first answer and rate Good

Then:

- the second card and progress are aligned

When:

- reveal and rate the last card

Then:

- completion receives focus and no phantom next card exists

<a id="playwright-study-session-03"></a>

### PLAYWRIGHT-STUDY-SESSION-03 Reports an unsuccessful answer without completing

カテゴリ: `interaction`

区分: 異常系

Given:

- answer saving fails

When:

- reveal and rate the first card

Then:

- failure is visible and completion is absent

<a id="playwright-study-session-04"></a>

### PLAYWRIGHT-STUDY-SESSION-04 Updates direction names without moving focus or answering

カテゴリ: `interaction`

区分: 正常系

Given:

- four default rating controls

When:

- switch to Japanese and update direction mappings

Then:

- names and captions follow mappings without a save

<a id="playwright-study-session-05"></a>

### PLAYWRIGHT-STUDY-SESSION-05 Advance once on an upward primary drag

カテゴリ: `interaction`

区分: 正常系

Given:

- advances a remote session on a primary upward mouse drag without flipping
- An unanswered remote study card with a following card

When:

- Open study and drag the card upward with the primary mouse button

Then:

- Rated progress saves and the next card front appears

Given:

- saves local-only progress and advances on a primary upward mouse drag
- An anonymous study session with two local cards

When:

- Open study and drag the current card upward

Then:

- The next local card front appears at the saved position

When:

- Open the rated local card

Then:

- Its FSRS memory records the rating

<a id="playwright-study-session-06"></a>

### PLAYWRIGHT-STUDY-SESSION-06 Ignores non-primary mouse drags

カテゴリ: `interaction`

区分: 正常系

Given:

- A remote study session with unchanged current progress

When:

- Open study and drag with the secondary and middle mouse buttons

Then:

- Non-primary drags leave the current card and session unchanged

<a id="playwright-study-session-07"></a>

### PLAYWRIGHT-STUDY-SESSION-07 Shows configured Study controls without changing the active session

カテゴリ: `interaction`

区分: 正常系

Given:

- An active session with configured controls and hidden swipe buttons

When:

- Open Study Help

Then:

- Help describes the configured actions and initially focuses Close

When:

- Tab inside the help dialog

Then:

- Focus stays within the dialog

When:

- Try study shortcuts while help is open

Then:

- Help blocks shortcuts without changing progress or position

When:

- Close help with Escape

Then:

- Focus returns to Help and swipe buttons stay hidden

<a id="playwright-study-session-08"></a>

### PLAYWRIGHT-STUDY-SESSION-08 Scrolls the entire front without gesture actions or accidental exit

カテゴリ: `interaction`

区分: 正常系

Given:

- A long study card front open in reading mode on a narrow viewport

When:

- Scroll, select and drag through the entire readable front

Then:

- Reading preserves the route, card content and saved progress

When:

- Toggle reading controls, switch between Study and View, and open Help

Then:

- Help describes reading shortcuts and the current card retains its progress

<a id="playwright-study-session-09"></a>

### PLAYWRIGHT-STUDY-SESSION-09 Toggles playback and swipe controls only on fresh presses

カテゴリ: `interaction`

区分: 正常系

Given:

- A study session with playback stopped and swipe controls visible

When:

- Press and hold Space

Then:

- Autoplay starts

When:

- Repeat Space keydown without releasing it

Then:

- Autoplay remains active

When:

- Release Space and press it freshly

Then:

- Autoplay pauses

When:

- Press and hold the swipe-controls shortcut

Then:

- Swipe buttons are hidden

When:

- Repeat the shortcut keydown without releasing it

Then:

- Swipe buttons remain hidden

When:

- Release the shortcut and press it freshly

Then:

- Swipe buttons return without recording an answer or advancing

<a id="playwright-study-session-10"></a>

### PLAYWRIGHT-STUDY-SESSION-10 Confines input and notification focus to Help

カテゴリ: `interaction`

区分: 正常系

Given:

- Help is open over a dismissible notification

When:

- press direction and display keys while notifications change

Then:

- Help keeps focus and no Card, setting, or progress changes

When:

- close Help

Then:

- the trigger regains focus and the remaining notification is interactive

<a id="playwright-study-session-11"></a>

### PLAYWRIGHT-STUDY-SESSION-11 Allows touch scrolling and pinch enlargement without card actions

カテゴリ: `interaction`

区分: 正常系

Given:

- A mobile study card front open in reading mode

When:

- Touch-scroll the reading surface

Then:

- The reading surface scrolls

Given:

- The reading surface geometry and mobile touch context are ready to pinch

When:

- Pinch outward across the reading surface

Then:

- The viewport enlarges without changing reading mode or position

<a id="playwright-study-session-12"></a>

### PLAYWRIGHT-STUDY-SESSION-12 Toggles and persists the Study Help button

カテゴリ: `interaction`

区分: 正常系

Given:

- Study Help and card actions are visible without overlapping

When:

- Hide the Help button through card actions

Then:

- The Help button is removed

When:

- Reload study

Then:

- Help stays hidden

When:

- Reopen card actions

Then:

- The Help toggle restores its disabled state

<a id="playwright-study-session-13"></a>

### PLAYWRIGHT-STUDY-SESSION-13 Exits view mode with a tap or Enter before flipping the card

カテゴリ: `interaction`

区分: 正常系

Given:

- A study card front open in reading mode

When:

- Tap the readable card front

Then:

- Reading mode exits without revealing the answer

When:

- Reenter reading mode and hold Enter through repeated keydown

Then:

- Enter exits reading mode without accidentally flipping the card

When:

- Press Enter again outside reading mode

Then:

- The study answer appears

When:

- Click the revealed study answer

Then:

- The answer closes

<a id="playwright-study-session-14"></a>

### PLAYWRIGHT-STUDY-SESSION-14 Keeps button actions and autoplay available in view mode

カテゴリ: `interaction`

区分: 正常系

Given:

- Study uses reading mode and a positive autoplay interval

When:

- Rate the current readable card with the configured button

Then:

- The next readable card starts at its top

When:

- Start autoplay while reading

Then:

- Autoplay advances to the following card

When:

- Pause autoplay

Then:

- Reading mode remains active with only the expected progress change

<a id="playwright-study-session-15"></a>

### PLAYWRIGHT-STUDY-SESSION-15 Shares and persists view mode across Study and Deck viewing

カテゴリ: `interaction`

区分: 正常系

Given:

- An ordinary study card with reading mode disabled

When:

- Enable reading mode and reload Study

Then:

- Reading mode is restored

When:

- Open the same deck in View mode

Then:

- Reading mode is shared with deck browsing

When:

- Exit reading mode in View and reopen Study after reload

Then:

- Ordinary study controls return and the reading preference is disabled

<a id="playwright-study-session-16"></a>

### PLAYWRIGHT-STUDY-SESSION-16 Keeps long text and all controls reachable on a short viewport

カテゴリ: `interaction`

区分: 正常系

Given:

- A short viewport with long text and all study controls enabled

When:

- Expand card actions and scroll to the reading surface

Then:

- The reading surface retains a usable height inside the viewport

When:

- Focus the reading surface and move to End

Then:

- The entire long front can be reached

When:

- Scroll the current study control into view

Then:

- The current control remains reachable
- Reading stays enabled without advancing the session

<a id="playwright-study-session-17"></a>

### PLAYWRIGHT-STUDY-SESSION-17 Match button labels and Help to directional actions

カテゴリ: `interaction`

区分: 正常系

Given:

- names the current direction actions (en, remapped=false)
- names the current direction actions (en, remapped=true)
- names the current direction actions (ja, remapped=false)
- names the current direction actions (ja, remapped=true)
- A study deck with the scenario language and direction mappings
- Study is open with its settled entry baseline

Then:

- Direction buttons expose the current action names and descriptions

When:

- Move keyboard focus to the next enabled direction action

Then:

- Focus skips disabled actions when mappings require it

When:

- Open Study Help

Then:

- Help describes each mapped action and leaving the current session

When:

- Dismiss help with Escape

Then:

- Focus returns without changing progress, session or preferences

<a id="playwright-study-session-18"></a>

### PLAYWRIGHT-STUDY-SESSION-18 Do not rate the next card on a held key

カテゴリ: `interaction`

区分: 正常系

Given:

- ignores held ArrowUp after saving and accepts a fresh press
- ignores held ArrowDown after saving and accepts a fresh press
- ignores held ArrowLeft after saving and accepts a fresh press
- ignores held ArrowRight after saving and accepts a fresh press
- A study session with an unanswered first card

When:

- Press and hold the configured rating key

Then:

- One answer saves and the next card becomes ready

When:

- Repeat keydown without releasing the held key

Then:

- No second answer or saved-state change occurs

When:

- Release the held key and press it freshly

Then:

- The next card is rated once with the configured rating

<a id="playwright-study-session-19"></a>

### PLAYWRIGHT-STUDY-SESSION-19 Ignore modified study shortcuts

カテゴリ: `interaction`

区分: 正常系

Given:

- ignores delivered modified keys and then accepts ordinary input
- Study entry persistence has settled before card and session baselines

When:

- Deliver `{key}` with `{modifiers}`

Then:

- Modified shortcuts are delivered and ignored
- All modified shortcuts leave saved card, session and answer history unchanged

When:

- Reveal the answer with ordinary Enter

Then:

- The current card answer appears

When:

- Close the answer and rate the card with an ordinary ArrowRight

Then:

- One Good answer saves and study advances

Given:

- keeps view mode persisted until an unmodified Enter
- A study card front open with reading mode persisted

When:

- Deliver Enter with `{modifiers}`

Then:

- Modified Enter leaves the readable front and preference unchanged
- Modified Enter preserves held state before reload

When:

- Reload study after the modified shortcuts

Then:

- Reading mode remains visible

When:

- Focus the reading surface and press Enter

Then:

- Ordinary Enter exits reading mode

When:

- Repeat Enter keydown without releasing it

Then:

- The current card stays unflipped

When:

- Release Enter and press it freshly

Then:

- The answer appears without advancing or recording an answer

<a id="playwright-study-session-20"></a>

### PLAYWRIGHT-STUDY-SESSION-20 Reset scroll position on card, side and mode changes

カテゴリ: `interaction`

区分: 正常系

Given:

- resets long-text scrolling after changing card
- resets long-text scrolling after changing side
- resets long-text scrolling after changing mode
- every Card has long text and the current reading surface is scrolled away from its beginning

When:

- change the Card, side, or reading mode

Then:

- the new reading surface begins at the top, including when the next Card is also scrollable

<a id="playwright-study-session-21"></a>

### PLAYWRIGHT-STUDY-SESSION-21 Distinguish revealing, tapping and text selection

カテゴリ: `interaction`

区分: 正常系

Given:

- reveals the current Card answer without changing progress
- An active study session with an unrevealed card

When:

- Reveal the current card answer

Then:

- The answer is visible without changing progress or position

Given:

- selects answer text without changing the Card state
- An active study session with answer text

When:

- Reveal and select the current card answer

Then:

- The answer text is selected without rating or advancing

Given:

- keeps the answer open when one letter is selected
- The current answer is open

When:

- Select one letter of the answer with a mouse drag shorter than a swipe

Then:

- The letter stays selected on the open answer without a rating

Given:

- returns to the same Card front when answer overlays are disabled
- The current answer is open with overlay actions disabled

When:

- Click the answer text

Then:

- The same card front returns without changing progress

<a id="playwright-study-session-22"></a>

### PLAYWRIGHT-STUDY-SESSION-22 Keep long answers readable above narrow controls

カテゴリ: `interaction`

区分: 正常系

Given:

- scrolls a long answer without changing the Card state
- A long answer open at the top of its scroll region

When:

- Scroll the answer with the mouse wheel

Then:

- The answer scrolls without changing the card or session

Given:

- keeps the full answer width beneath overlays on a narrow viewport
- A narrow viewport with a long-answer study card

When:

- Open study and reveal the answer

Then:

- The answer fills the region beneath both overlays without advancing

Given:

- scrolls a long answer with wheel and touch from edge overlays
- A long answer open at the top with visible edge overlays

When:

- Scroll from the left overlay with the mouse wheel

Then:

- The answer scrolls from the overlay

When:

- Reset scrolling and drag upward from the right overlay by touch

Then:

- Touch scrolls the answer without rating or advancing

<a id="playwright-study-session-23"></a>

### PLAYWRIGHT-STUDY-SESSION-23 Trigger only the assigned action on each answer overlay

カテゴリ: `interaction`

区分: 正常系

Given:

- runs the mapped left overlay action once and shows the next Card front
- The current answer is open with a mapped left overlay

When:

- Activate the left answer overlay

Then:

- The assigned Good rating is saved once and the next card front is shown

Given:

- runs the mapped right overlay action once and shows the next Card front
- The current answer is open with a mapped right overlay

When:

- Activate the right answer overlay

Then:

- The assigned Again rating is saved once and the next card front is shown

<a id="playwright-study-session-24"></a>

### PLAYWRIGHT-STUDY-SESSION-24 Prevents returning to previous Cards through study controls

カテゴリ: `interaction`

区分: 正常系

Given:

- An active study session with progress controls

When:

- Try moving the progress slider to the beginning with Home

Then:

- Keyboard input cannot change the current position

When:

- Try clicking an earlier progress position

Then:

- The current card, progress and saved position stay unchanged

<a id="playwright-study-session-25"></a>

### PLAYWRIGHT-STUDY-SESSION-25 Match directional grades across input methods

カテゴリ: `interaction`

区分: 正常系

Given:

- saves an again answer and progress and advances to the next Card
- A remote study session ready for an Again rating

When:

- Rate the current card Again

Then:

- The rating saves and study advances to the next card

Given:

- maps button left to again
- maps button down to hard
- maps button right to good
- maps button up to easy
- maps key left to again
- maps key down to hard
- maps key right to good
- maps key up to easy
- maps swipe left to again
- maps swipe down to hard
- maps swipe right to good
- maps swipe up to easy
- maps edge left to again
- maps edge right to good
- a fresh independent Card with default rating directions and successful saves

When:

- rate the Card using the chosen direction and input

Then:

- one matching answer and schedule reach the save boundary and only the next Card is shown

<a id="playwright-study-session-26"></a>

### PLAYWRIGHT-STUDY-SESSION-26 Preserve answers and memory during non-rating actions

カテゴリ: `interaction`

区分: 正常系

Given:

- skips without creating an answer and advances
- A remote study session ready to skip a card

When:

- Skip the current card

Then:

- Study advances without a rating or answer history

Given:

- preserves answers and memory during reveal
- preserves answers and memory during help
- preserves answers and memory during leave
- preserves answers and memory during slider
- preserves answers and memory during autoplay
- preserves answers and memory during skip
- an active session with navigation and non-rating controls

When:

- perform the selected operation without rating

Then:

- no answer or Card mutation occurs and only movement operations advance

<a id="playwright-study-session-27"></a>

### PLAYWRIGHT-STUDY-SESSION-27 Block conflicting actions during a pending save

カテゴリ: `interaction`

区分: 正常系

Given:

- prevents conflicting inputs while answer is pending
- prevents conflicting inputs while position is pending
- prevents conflicting inputs while abandon is pending
- the selected regular-account save remains unresolved

When:

- initiate the save and repeat rating, Skip, slider, and autoplay commands

Then:

- no duplicate or additional movement is requested while the controls are blocked

When:

- the save is accepted

Then:

- the received session is usable or explicit abandonment returns to the list

Given:

- keeps the last pending answer in saving until success
- a one-Card session whose answer acknowledgement is held

When:

- answer while the session becomes absent before acknowledgement

Then:

- saving stays on this route without premature completion

When:

- the acknowledgement succeeds

Then:

- completion appears only after success

<a id="playwright-study-session-28"></a>

### PLAYWRIGHT-STUDY-SESSION-28 Ignore stale session completions

カテゴリ: `interaction`

区分: 正常系

Given:

- ignores a delayed old save after changing account
- ignores a delayed old save after changing session
- an answer is pending before a new account or session arrives

When:

- the old answer fails after the replacement

Then:

- the replacement becomes usable after the old save settles without an old failure or extra movement

When:

- in the replacement-session case, reveal its current Card after saving unlocks

Then:

- the replacement Card's answer is available without the old save failure

<a id="playwright-study-session-29"></a>

### PLAYWRIGHT-STUDY-SESSION-29 Returns to Decks after explicit session abandonment

カテゴリ: `interaction`

区分: 正常系

Given:

- an unfinished session with an End session direction

When:

- explicitly end the session

Then:

- the Deck list replaces the session without a completion message

<a id="playwright-study-session-30"></a>

### PLAYWRIGHT-STUDY-SESSION-30 Continues after a partial answer-history failure

カテゴリ: `interaction`

区分: 異常系

Given:

- history fails once while memory and position saves succeed

When:

- answer the first Card

Then:

- failure is visible at the received next Card without success feedback

When:

- answer the next Card successfully

Then:

- the third front and success direction appear without retrying the failed answer

<a id="playwright-study-session-31"></a>

### PLAYWRIGHT-STUDY-SESSION-31 Preserves the next operation through a late anonymous diagnostic

カテゴリ: `interaction`

区分: 異常系

Given:

- anonymous saves are locally accepted before remote state and diagnostics arrive

When:

- answer before receiving the next position and start another accepted operation

Then:

- the old diagnostic leaves the current session usable and received progress controls the view

<a id="playwright-study-session-32"></a>

### PLAYWRIGHT-STUDY-SESSION-32 Displays a restored position after saving memory and history

カテゴリ: `interaction`

区分: 異常系

Given:

- memory and history succeed while position saving fails

When:

- rate the Card and receive the failed position with restored state

Then:

- failure and restored Card appear while accepted memory and history remain

<a id="playwright-study-session-33"></a>

### PLAYWRIGHT-STUDY-SESSION-33 Report total cards on completion regardless of answer count

カテゴリ: `interaction`

区分: 正常系

Given:

- shows total target Cards after single completion in en
- shows total target Cards after skip completion in en
- shows total target Cards after slider completion in en
- shows total target Cards after single completion in ja
- shows total target Cards after skip completion in ja
- shows total target Cards after slider completion in ja
- a one-Card or three-Card session in the selected language

When:

- bypass earlier Cards without rating and rate the final Card

Then:

- completion uses the target count, receives focus, and waits for explicit return

When:

- return to the Deck list

Then:

- this Deck has no Continue action

<a id="playwright-study-session-34"></a>

### PLAYWRIGHT-STUDY-SESSION-34 Retains the direct study URL during loading and displays late progress

カテゴリ: `interaction`

区分: 正常系

Given:

- the direct study URL has an unresolved session load

When:

- inspect the loading route and Deck list actions

Then:

- loading alone leaves the Start action available

When:

- return to the study URL and receive a session at position two

Then:

- the received ordered position becomes visible

<a id="playwright-study-session-35"></a>

### PLAYWRIGHT-STUDY-SESSION-35 Disables zero-interval autoplay while preserving manual learning

カテゴリ: `interaction`

区分: 正常系

Given:

- interval zero with autoplay and playback preferences enabled

When:

- time passes and Help is opened

Then:

- Help explains unavailable autoplay and the position has not moved

When:

- close Help, press Space, and manually Skip

Then:

- zero-interval controls stay absent and preferences are unchanged

When:

- manually move to the next Card

Then:

- manual learning advances normally

<a id="playwright-study-session-36"></a>

### PLAYWRIGHT-STUDY-SESSION-36 Restoring a positive interval preserves the active study session and playback preferences

カテゴリ: `interaction`

区分: 正常系

Given:

- A deck configured with zero interval and autoplay enabled

When:

- Start a study session with zero interval

Then:

- The session starts without playback controls or a progress slider

When:

- Let time pass without a manual answer

Then:

- The session identity and position remain unchanged

When:

- Open Study Help

Then:

- Help explains why autoplay and playback controls are unavailable

When:

- Close help and try Space after clearing control focus

Then:

- Neither playback nor the current session changes

When:

- Rate the current card Good manually

Then:

- Manual rating advances and saves the next position

When:

- Leave study and open autoplay settings

Then:

- The saved interval is still zero

When:

- Restore a positive autoplay interval

Then:

- Only the interval changes while the session position is preserved

When:

- Continue the active deck

Then:

- Playback resumes with controls at the saved card

When:

- Pause playback

Then:

- Playback pauses without changing preferences, deck or cards

<a id="playwright-study-session-37"></a>

### PLAYWRIGHT-STUDY-SESSION-37 Keeps recovery guidance and every study control inside a mobile viewport

カテゴリ: `interaction`

区分: 異常系

Given:

- an anonymous deck with one healthy card and one incoming invalid card

When:

- start the healthy card and use a mobile viewport

Then:

- the warning, front, all ratings, playback and progress fit without page scrolling

When:

- play then pause without answering

Then:

- the session remains incomplete

When:

- rate the healthy card Good

Then:

- the single-card session completes

<a id="playwright-study-session-38"></a>

### PLAYWRIGHT-STUDY-SESSION-38 Release the interaction lock on failure before rollback

カテゴリ: `interaction`

区分: 異常系

Given:

- unlocks after failed answer before rollback arrives
- unlocks after failed position before rollback arrives
- unlocks after failed abandon before rollback arrives
- a regular-account save is held pending

When:

- the save fails before restored state arrives

Then:

- failure is visible and controls unlock immediately

When:

- restored position zero subsequently arrives

Then:

- the restored first Card is displayed

<a id="playwright-study-session-39"></a>

### PLAYWRIGHT-STUDY-SESSION-39 Explains an absent session and displays late session delivery

カテゴリ: `interaction`

区分: 異常系

Given:

- loading has finished with no session for this URL

When:

- inspect the unavailable state

Then:

- an explicit return is offered while the URL is retained

When:

- a session arrives at its third Card

Then:

- received Card and progress replace the unavailable explanation

<a id="playwright-study-session-40"></a>

### PLAYWRIGHT-STUDY-SESSION-40 Ignore modified right and accept ordinary right once

カテゴリ: `interaction`

区分: 正常系

Given:

- ignores modified ArrowRight then rates normally with controls off
- ignores modified ArrowRight then rates normally with controls on
- first of three fixed cards with controls configured

When:

- deliver Ctrl, Meta and Alt ArrowRight

Then:

- one unmodified direction rates once and updates the real card

<a id="playwright-study-session-41"></a>

### PLAYWRIGHT-STUDY-SESSION-41 Rejects answers for the prior identity after an account change

カテゴリ: `interaction`

区分: 異常系

Given:

- a session was opened before authentication changes

When:

- attempt a rating with the old keyboard gesture

Then:

- no old Card answer reaches persistence

<a id="playwright-study-controls-11"></a>

### PLAYWRIGHT-STUDY-CONTROLS-11 Component requests playback once and updates pressed state

カテゴリ: `interaction`

区分: 正常系

Given:

- stopped controller

When:

- click Play

Then:

- playback is requested once

<a id="playwright-study-controls-12"></a>

### PLAYWRIGHT-STUDY-CONTROLS-12 Component requests playback once with Enter

カテゴリ: `interaction`

区分: 正常系

Given:

- focused stopped controller

When:

- press Enter

Then:

- playback is requested once

<a id="playwright-study-controls-13"></a>

### PLAYWRIGHT-STUDY-CONTROLS-13 Component emits a numeric position

カテゴリ: `interaction`

区分: 正常系

Given:

- controller slider

When:

- select position three

Then:

- position callback carries a number

<a id="playwright-study-controls-14"></a>

### PLAYWRIGHT-STUDY-CONTROLS-14 Component handles directions keyboard activation

カテゴリ: `interaction`

区分: 正常系

Given:

- component handles directions keyboard activation
- component handles disabled-direction keyboard activation
- direction control

When:

- activate or tab past left

Then:

- enabled activation runs once and disabled stays excluded

<a id="playwright-study-controls-15"></a>

### PLAYWRIGHT-STUDY-CONTROLS-15 Component handles directions keyboard activation

カテゴリ: `interaction`

区分: 正常系

Given:

- component handles directions keyboard activation
- component handles disabled-direction keyboard activation
- direction control

When:

- activate or tab past left

Then:

- enabled activation runs once and disabled stays excluded

<a id="playwright-study-controls-16"></a>

### PLAYWRIGHT-STUDY-CONTROLS-16 Component requests Skip exactly once

カテゴリ: `interaction`

区分: 正常系

Given:

- ready Skip

When:

- click Skip

Then:

- the callback runs once

<a id="playwright-study-session-42"></a>

### PLAYWRIGHT-STUDY-SESSION-42 Shows right-direction feedback and expires it within two seconds

カテゴリ: `interaction`

区分: 正常系

Given:

- visible feedback is enabled for a ready real study session

When:

- rate the first card Good using the right direction

Then:

- the nondismissible feedback names the action, shows the mapped icon, and the real rating advances

When:

- two seconds elapse

Then:

- feedback and its direction icon have disappeared

<a id="playwright-study-session-43"></a>

### PLAYWRIGHT-STUDY-SESSION-43 Rates Good from the answer and advances to the next card front

カテゴリ: `interaction`

区分: 正常系

Given:

- first of three unrated cards with direction buttons, Skip, and no answer overlays

When:

- reveal the answer

Then:

- the answer keeps the study dock and Skip without the toolbar or answer overlays

When:

- rate Good from the answer without returning to the front

Then:

- the next card front is shown and one Good answer is saved

<a id="playwright-study-session-44"></a>

### PLAYWRIGHT-STUDY-SESSION-44 Ignores taps beside the answer dock instead of running answer overlays

カテゴリ: `interaction`

区分: 異常系

Given:

- the first answer of two cards at 375px with direction buttons and answer overlays

When:

- tap the margins left of and below the dock

Then:

- the first answer stays and nothing is rated

<a id="playwright-study-session-45"></a>

### PLAYWRIGHT-STUDY-SESSION-45 Shows each rating's interval and saves the previewed review interval

カテゴリ: `interaction`

区分: 正常系

Given:

- a new first card and a review card due at the fixed study time, with the schedule on

Then:

- the new card shows the scheduler's intervals under each rating

When:

- rate the first card Good

Then:

- the review card shows its own intervals

When:

- rate the review card Good

Then:

- the saved review interval is the 11 days its Good button showed

<a id="playwright-study-session-46"></a>

### PLAYWRIGHT-STUDY-SESSION-46 Shows no interval for directions that do not rate

カテゴリ: `render`

区分: 正常系

Given:

- the schedule is on and only right rates a card

When:

- Display the study session view.

Then:

- only Good shows an interval and the other descriptions keep their captions

<a id="playwright-study-session-47"></a>

### PLAYWRIGHT-STUDY-SESSION-47 Shows no interval when the session ignores the review schedule

カテゴリ: `render`

区分: 正常系

Given:

- the schedule is off with the default rating directions

When:

- Display the study session view.

Then:

- every rating keeps its name and shows only its caption

<a id="playwright-study-session-48"></a>

### PLAYWRIGHT-STUDY-SESSION-48 Localize review intervals from minutes through years

カテゴリ: `render`

区分: 正常系

Given:

- localizes scheduled rating intervals for stability 0.01 in en
- localizes scheduled rating intervals for stability 1 in en
- localizes scheduled rating intervals for stability 10 in en
- localizes scheduled rating intervals for stability 1000 in en
- localizes scheduled rating intervals for stability 0.01 in ja
- localizes scheduled rating intervals for stability 1 in ja
- localizes scheduled rating intervals for stability 10 in ja
- localizes scheduled rating intervals for stability 1000 in ja
- the schedule is enabled for a reviewed Card with an independently calculated reference interval

| Unit | Length | Upper bound | Precision |
| --- | --- | --- | --- |
| Minute | 1 minute | 60 | Integer, minimum 1 |
| Hour | 60 minutes | 24 | Integer |
| Day | 24 hours | 30 | Integer |
| Month | 30.4375 days | 12 | One decimal |
| Year | 365.25 days | None | One decimal |

When:

- receive the saved Card's specified memory stability

Then:

- all four ratings display the reference values with localized short units

<a id="playwright-study-session-49"></a>

### PLAYWRIGHT-STUDY-SESSION-49 Keep grades, intervals and answers visible on narrow screens

カテゴリ: `render`

区分: 正常系

Given:

- fits the rating intervals beside a visible answer at 320x568
- fits the rating intervals beside a visible answer at 812x375
- a narrow or short viewport with the schedule on

When:

- reveal the first answer

Then:

- the four intervals fit inside separate buttons and the answer stays above the dock

<a id="playwright-study-session-50"></a>

### PLAYWRIGHT-STUDY-SESSION-50 Keeps the intervals and saves a rating when the shown card was rated on a later UTC day

カテゴリ: `interaction`

区分: 異常系

Given:

- the new first card is shown with the schedule on

When:

- another device rates the shown card Good at 00:30 UTC on the next day

Then:

- the card stays and its intervals are measured from that later review

When:

- rate the shown card Good

Then:

- the rating is saved from that later review and the next card is shown

<a id="playwright-study-session-51"></a>

### PLAYWRIGHT-STUDY-SESSION-51 Refreshes rating intervals when the days counted since the last review increase

カテゴリ: `interaction`

区分: 正常系

Given:

- a Card last reviewed ten days earlier at 18:00 UTC remains visible immediately before UTC midnight

When:

- midnight arrives without any Card or focus change

Then:

- intervals stay because ten days are still counted

When:

- ten and a half days have passed since the last review

Then:

- intervals match the independent scheduler reference for eleven days

When:

- another 24 hours pass with the same Card still shown

Then:

- a second daily update occurs without answering or moving

<a id="playwright-study-session-52"></a>

### PLAYWRIGHT-STUDY-SESSION-52 Shows what remains and opens Study Start for the same deck by keyboard

カテゴリ: `interaction`

区分: 正常系

Given:

- the schedule is on and the deck keeps one due, one new, and one soon-due card

Then:

- the remaining due and new counts follow the deck list's counts

When:

- Tab past Back to deck list to Keep studying and press Enter

Then:

- Study Start for the same deck opens without starting a session

<a id="playwright-study-session-53"></a>

### PLAYWRIGHT-STUDY-SESSION-53 Updates the remaining counts when a card becomes due on the open screen

カテゴリ: `interaction`

区分: 正常系

関連仕様: [PLAYWRIGHT-STUDY-SESSION-52](#playwright-study-session-52)

Given:

- the completion screen shows one due and one new card

When:

- the soon-due card's due time passes

Then:

- the due count includes it

<a id="playwright-study-session-54"></a>

### PLAYWRIGHT-STUDY-SESSION-54 Says nothing remains and offers only the way back

カテゴリ: `interaction`

区分: 正常系

Given:

- the schedule is on and the session studied every card in the deck

Then:

- the screen says nothing remains and hides Keep studying

When:

- Tab to Back to deck list and press Enter

Then:

- the deck list opens

<a id="playwright-study-session-55"></a>

### PLAYWRIGHT-STUDY-SESSION-55 Offers Study Start without counts when the schedule is off

カテゴリ: `interaction`

区分: 正常系

Given:

- the schedule is off and the session studied both cards

Then:

- neither remaining counts, the nothing-left note, nor the next review time appear

When:

- select Keep studying

Then:

- Study Start for the same deck can start both cards again

<a id="playwright-study-session-56"></a>

### PLAYWRIGHT-STUDY-SESSION-56 Read a long front without advancing on scroll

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

Given:

- scrolls a long front with touch without rating it at 390x844
- scrolls a long front with touch without rating it at 1280x800
- The long front is open outside view mode

When:

- Drag the front upward with touch

Then:

- The front scrolls without rating, moving, or flipping the card

<a id="playwright-study-session-57"></a>

### PLAYWRIGHT-STUDY-SESSION-57 Rates a one-line front with up and down touch swipes at 844x390

カテゴリ: `interaction`

区分: 正常系

Given:

- A one-line front in Study at 844x390 with the default controls

When:

- Swipe the front up with touch

Then:

- The card is rated Easy and the next front appears

When:

- Swipe the next front down with touch

Then:

- That card is rated Hard and the third front appears

<a id="playwright-study-session-58"></a>

### PLAYWRIGHT-STUDY-SESSION-58 Keeps long Japanese captions, saving, and every control in one row at 568x320

カテゴリ: `interaction`

区分: 正常系

Given:

- Study in Japanese at 568x320 with three long swipe captions and answer saving on hold

When:

- Swipe the front up with touch

Then:

- While the answer saves, every control stays in the row with its full name

When:

- The held answer finishes saving

Then:

- The card is rated Easy and the next front appears

<a id="playwright-study-session-59"></a>

### PLAYWRIGHT-STUDY-SESSION-59 Reveal the answer with a visible front control

カテゴリ: `interaction`

区分: 正常系

Given:

- reveals the answer from a visible control in en
- reveals the answer from a visible control in ja
- the first card front of a two-card session

When:

- select `{showAnswer}`

Then:

- the same card's answer opens with progress unchanged

Given:

- offers Show answer only outside view mode and beside another dock control
- the first card front with swipe and playback controls and Skip hidden

When:

- turn on View mode

Then:

- Show answer is hidden

When:

- turn off View mode and hide swipe and playback controls

Then:

- the front shows no dock and no Show answer

When:

- show swipe controls again

Then:

- Show answer returns beside them

<a id="playwright-study-session-60"></a>

### PLAYWRIGHT-STUDY-SESSION-60 Preserve Space after revealing the answer

カテゴリ: `interaction`

区分: 正常系

Given:

- toggles autoplay with Space after Enter reveals the answer in study
- toggles autoplay with Space after tap reveals the answer in study
- Playback is stopped and `{reveal}` reveals the first answer

When:

- Press Space

Then:

- Autoplay starts without recording an answer

<a id="playwright-study-session-61"></a>

### PLAYWRIGHT-STUDY-SESSION-61 Hides and restores the Back button through card actions

カテゴリ: `interaction`

区分: 正常系

Given:

- Study shows the Back button at the top left

When:

- Hide the Back button through card actions and close them

Then:

- The Back button is removed while the card actions remain

When:

- Show the Back button again through card actions and close them

Then:

- The Back button returns at the top left

When:

- Choose the Back button

Then:

- The deck list opens

<a id="playwright-study-session-62"></a>

### PLAYWRIGHT-STUDY-SESSION-62 Moves the position without rating a Card on repeated progress slider keys

カテゴリ: `interaction`

区分: 正常系

Given:

- A focused slider on an unrated card, with saving on hold

When:

- Press Right Arrow, then press it again while the position is saving

Then:

- The slider keeps focus and the position until saving finishes

When:

- Saving finishes and Right Arrow is pressed once more

Then:

- The third card is shown and no card is rated

<a id="playwright-study-session-63"></a>

### PLAYWRIGHT-STUDY-SESSION-63 Counts every rating of a resumed session without skipped cards

カテゴリ: `interaction`

区分: 正常系

Given:

- a 320x568 screen shows the last of three cards after one Easy and one skipped, and another session has a Hard answer

When:

- rate the last card Again

Then:

- three cards show as Again 1, Hard 0, Good 0 and Easy 1 within the screen width

When:

- the text size is raised to 200%

Then:

- every rating name still fits its tile on one line

<a id="playwright-study-session-64"></a>

### PLAYWRIGHT-STUDY-SESSION-64 Keeps the next actions when the answers cannot be read

カテゴリ: `interaction`

区分: 異常系

Given:

- the schedule is off and a two-card session completed, but its saved answers cannot be read

Then:

- every rating shows a dash that is read as unknown, without an error notice

When:

- select Keep studying

Then:

- Study Start opens for the same deck

<a id="playwright-study-session-65"></a>

### PLAYWRIGHT-STUDY-SESSION-65 Hide the next answer when a session update changes the Card

カテゴリ: `interaction`

区分: 正常系

Given:

- shows the next front after a session position update
- shows the next front after a session replacement update
- the first Card's answer is open

When:

- a session update for the same Card arrives

Then:

- its answer stays open

When:

- a session update that selects the second Card arrives

Then:

- the second front appears without its answer

<a id="playwright-study-session-66"></a>

### PLAYWRIGHT-STUDY-SESSION-66 Leaves the next answer to the learner while a rating saves

カテゴリ: `interaction`

区分: 正常系

Given:

- the first Card's answer is open and answer saves are held

When:

- rate the first Card

Then:

- the second front appears without its answer before the save settles

When:

- reveal the second answer and let the save succeed

Then:

- the second answer stays open with the controls ready

<a id="playwright-study-session-67"></a>

### PLAYWRIGHT-STUDY-SESSION-67 Cancels a touch swipe that returns to its start

カテゴリ: `interaction`

区分: 正常系

Given:

- The first front in Study at 390x844 with the default rating directions

When:

- Swipe the front 120px right with touch, return, and release `{place}`

Then:

- The same front stays without a rating, a move, or a flip

When:

- Swipe the front right with touch and release away from its start

Then:

- The card is rated Good once and the next front appears

<a id="playwright-study-session-68"></a>

### PLAYWRIGHT-STUDY-SESSION-68 Shows the next review time until it arrives

カテゴリ: `interaction`

区分: 正常系

関連仕様: [PLAYWRIGHT-STUDY-SESSION-54](#playwright-study-session-54)

Given:

- the schedule is on, no card is left now, and tomorrow cards with the study tag are due at 9:00 and 11:00 and one without it at 8:00

Then:

- the screen gives tomorrow at 9:00 as the next review and offers only the way back

When:

- the clock reaches 9:00 with the screen open

Then:

- the remaining count and Keep studying replace the time without starting a session

<a id="playwright-study-session-69"></a>

### PLAYWRIGHT-STUDY-SESSION-69 Offers a way out when the Deck does not exist

カテゴリ: `interaction`

区分: 異常系

Given:

- the study URL of a missing Deck is opened from an existing study session

When:

- choose Go back

Then:

- the previous study session returns

When:

- open the missing Deck again and choose Go home

Then:

- the Deck list opens

<a id="playwright-study-session-70"></a>

### PLAYWRIGHT-STUDY-SESSION-70 Keep the same card after pressing Show answer twice

カテゴリ: `interaction`

区分: 正常系

Given:

- keeps the card after pressing Show answer twice at 375x812 with Skip on
- keeps the card after pressing Show answer twice at 375x812 with Skip off
- keeps the card after pressing Show answer twice at 844x390 with Skip on
- the first card front and a point at `{ratio}` of Show answer's width

When:

- press that point twice

Then:

- the first card's answer stays open and no movement is requested

<a id="playwright-study-session-71"></a>

### PLAYWRIGHT-STUDY-SESSION-71 Returns to the deck list while the last answer is pending

カテゴリ: `interaction`

区分: 正常系

Given:

- a one-Card session whose answer acknowledgement is held

When:

- rate the Card and choose Back to deck list

Then:

- the deck list opens with the answer submitted once

When:

- the acknowledgement succeeds

Then:

- the deck list stays open without a completion screen

<a id="playwright-study-session-72"></a>

### PLAYWRIGHT-STUDY-SESSION-72 Rate the shown answer once with a number key

カテゴリ: `interaction`

区分: 正常系

Given:

- rates the shown answer once with 1 as again
- rates the shown answer once with 2 as hard
- rates the shown answer once with 3 as good
- rates the shown answer once with 4 as easy
- the first Card's answer is open and saves succeed

When:

- press and hold the number key

Then:

- the matching rating is saved and the next front is shown

When:

- reveal the next answer while the held key repeats

Then:

- the next Card is not rated

<a id="playwright-study-session-73"></a>

### PLAYWRIGHT-STUDY-SESSION-73 Ignores number keys until the answer is shown

カテゴリ: `interaction`

区分: 正常系

Given:

- the first Card's front

When:

- press every number key and then reveal the answer

Then:

- the same Card's answer opens without a rating

<a id="playwright-study-session-74"></a>

### PLAYWRIGHT-STUDY-SESSION-74 List the number keys in Help

カテゴリ: `render`

区分: 正常系

Given:

- lists the number keys in Help in en
- lists the number keys in Help in ja
- an active study session

When:

- open Help

Then:

- Help names the number keys and their ratings

<a id="playwright-study-session-75"></a>

### PLAYWRIGHT-STUDY-SESSION-75 Follow links in the Study answer without returning to the front

カテゴリ: `interaction`

区分: 正常系

Given:

- A math answer with a footnote is open in Study

When:

- Follow the footnote reference with `{input}`

Then:

- The address points to the footnote, which is readable on the open answer

When:

- Follow the link back to the reference with `{input}`

Then:

- The address points to the reference, which is readable on the open answer

When:

- Click the ordinary text of the answer

Then:

- The front of the same card returns without a rating

<a id="playwright-study-session-77"></a>

### PLAYWRIGHT-STUDY-SESSION-77 Scrolls a long front with the up and down arrow keys without rating it

カテゴリ: `interaction`

区分: 正常系

Given:

- A front taller than a 390x844 screen was just opened outside view mode

When:

- Press ArrowDown without clicking or pressing Tab first

Then:

- The front scrolls down and its card stays unrated

When:

- Press ArrowUp

Then:

- The front scrolls back to its first line and its card stays unrated

<a id="playwright-study-controls-27"></a>

### PLAYWRIGHT-STUDY-CONTROLS-27 Pauses autoplay while the page is hidden and resumes a full interval

カテゴリ: `interaction`

区分: 正常系

Given:

- playback started on the first card with a one-second interval

When:

- the page is hidden for longer than the interval

Then:

- the session stays on the first card

When:

- the page is shown again for less than the interval

Then:

- the first card still stays with playback selected

When:

- the rest of the interval passes

Then:

- the session moves on to the second card only

<a id="playwright-study-controls-28"></a>

### PLAYWRIGHT-STUDY-CONTROLS-28 Stops autoplay after a failed move until Play is pressed again

カテゴリ: `interaction`

区分: 異常系

Given:

- autoplay has requested a move from the first card and its save is held

When:

- the save fails

Then:

- the failure is announced and playback is off

When:

- Help opens and closes and several intervals pass

Then:

- no further move is requested and the preferences are unchanged

When:

- press Play and let the next move succeed

Then:

- the second card follows with playback still on

<a id="playwright-study-session-78"></a>

### PLAYWRIGHT-STUDY-SESSION-78 Keep the rating buttons apart with large text

カテゴリ: `render`

区分: 正常系

Given:

- keeps the rating buttons apart at 150% text on a 390x844 screen
- keeps the rating buttons apart at 200% text on a 375x812 screen
- keeps the rating buttons apart at 150% text on a 320x568 screen
- keeps the rating buttons apart at 200% text on a 320x568 screen
- the first front is open in Study with the schedule on

When:

- the text size is raised

Then:

- the four buttons stay inside the dock with their text and at least 44px wide and tall, without overlapping
