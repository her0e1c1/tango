# Study Session E2E テスト仕様書

## 目的

Check starting, continuing, restarting and ending sessions and their effect on study history.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| STUDY-SESSION-22 | read | 正常系 | [Resumes cached study offline and in another browser after reopening](#study-session-22) |
| STUDY-SESSION-24 | read | 正常系 | [Opens the saved study URL directly without returning to the deck list](#study-session-24) |
| STUDY-SESSION-34 | read | 正常系 | [Displays cached study history during a network outage](#study-session-34) |
| STUDY-SESSION-04 | write | 正常系 | [Restarts an in-progress Deck from a new session](#study-session-04) |
| STUDY-SESSION-03 | write | 正常系 | [Returns and continues from the same Card](#study-session-03) |
| STUDY-SESSION-06 | batch | 正常系 | [Keeps multiple Deck sessions independent](#study-session-06) |
| STUDY-SESSION-05 | write | 正常系 | [Finishes the final Card and shows the completion screen](#study-session-05) |
| STUDY-SESSION-07 | write | 正常系 | [Preserves local-only progress and session position across reload](#study-session-07) |
| STUDY-SESSION-08 | batch | 正常系 | [Reveals, persists, and applies an additional Study tag](#study-session-08) |
| STUDY-SESSION-09 | write | 正常系 | [Shows independent starts and completions after studying](#study-session-09) |
| STUDY-SESSION-12 | write | 正常系 | [Restores anonymous study history from the device cache](#study-session-12) |
| STUDY-SESSION-25 | write | 正常系 | [Resumes the newer active session despite clock skew on an ended session](#study-session-25) |
| STUDY-SESSION-28 | write | 正常系 | [Excludes an explicitly ended unfinished session from completions](#study-session-28) |
| STUDY-SESSION-29 | batch | 正常系 | [Excludes unfinished study of a deleted deck from completions](#study-session-29) |
| STUDY-SESSION-27 | write | 異常系 | [Retains the previous position after a failed Restart and permits retry](#study-session-27) |

<a id="study-session-22"></a>

### STUDY-SESSION-22 Resumes cached study offline and in another browser after reopening

カテゴリ: `read`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- A synchronized study session is cached in this browser

When:

- Leave study, allow time to pass, and reopen its saved URL offline

Then:

- The cached session keeps its position without expiring

When:

- Close this page and continue the synchronized account in an independent browser

Then:

- The independent browser resumes the same order and position

<a id="study-session-24"></a>

### STUDY-SESSION-24 Opens the saved study URL directly without returning to the deck list

カテゴリ: `read`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- A remote account has a saved study position

When:

- Open the study URL before the initial data has loaded

Then:

- The same URL displays the saved card and position

When:

- Open the start screen directly

Then:

- Start remains available after the initial read completes

<a id="study-session-34"></a>

### STUDY-SESSION-34 Displays cached study history during a network outage

カテゴリ: `read`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A linked account has loaded its completed study history

When:

- Disconnect and reopen study history

Then:

- The cached counts remain visible with a limited cloud-history notice

<a id="study-session-04"></a>

### STUDY-SESSION-04 Restarts an in-progress Deck from a new session

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- A deck with a previous in-progress session

When:

- Restart the deck and begin study

Then:

- A new session starts from the first card
- The previous session is abandoned and only the new one is in progress

<a id="study-session-03"></a>

### STUDY-SESSION-03 Returns and continues from the same Card

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- An active session left at its current card on the deck list

When:

- Continue studying the deck

Then:

- The same session and card resume with updated recency

<a id="study-session-06"></a>

### STUDY-SESSION-06 Keeps multiple Deck sessions independent

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`multi-study-sessions`](./fixture/multi-study-sessions.yaml)
- Two decks with independent active sessions

When:

- Rate a card in the first deck and leave study

Then:

- The deck list opens

When:

- Continue the second deck

Then:

- Only the first deck progress has advanced

<a id="study-session-05"></a>

### STUDY-SESSION-05 Finishes the final Card and shows the completion screen

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-last`](./fixture/study-session-last.yaml)
- A study session at its final card

When:

- Rate the final card Easy

Then:

- The completion screen receives focus and describes the session

When:

- Return to the deck list

Then:

- The completed session cannot be continued and final progress is saved

<a id="study-session-07"></a>

### STUDY-SESSION-07 Preserves local-only progress and session position across reload

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-start-local`](./fixture/study-session-start-local.yaml)
- An anonymous session advanced once with review scheduling enabled

When:

- Reload the active session

Then:

- The next card front and position are restored

When:

- Return home and continue the deck

Then:

- The same next card resumes

When:

- Open the previously rated card

Then:

- Its FSRS memory includes a valid next review time

When:

- Open a later review after the saved due time

Then:

- Both saved cards are available to review again

When:

- Start studying both due cards

Then:

- The previously rated card is first

When:

- Rate that card Good again

Then:

- Study advances to the next card

When:

- Reload the active anonymous session

Then:

- The next position persists without writing any remote records

<a id="study-session-08"></a>

### STUDY-SESSION-08 Reveals, persists, and applies an additional Study tag

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-tag-disclosure`](./fixture/study-tag-disclosure.yaml)
- Study settings with additional tags initially hidden

When:

- Reveal the remaining study tags

Then:

- The additional target tag becomes visible

When:

- Select the additional study tag

Then:

- The filter saves automatically and allows one card

When:

- Reload the study settings and reopen the tags

Then:

- The additional tag stays visible and selected

When:

- Start the filtered study session

Then:

- The selected card is the only card in the saved session

<a id="study-session-09"></a>

### STUDY-SESSION-09 Shows independent starts and completions after studying

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`remote-deck-with-cards`](./fixture/remote-deck-with-cards.yaml)
- A remote deck ready for a complete study session

When:

- Complete study and open its history

Then:

- History shows one start and one completion

<a id="study-session-12"></a>

### STUDY-SESSION-12 Restores anonymous study history from the device cache

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`local-deck-with-cards`](./fixture/local-deck-with-cards.yaml)
- An anonymous deck with completed study history in its cache

When:

- Reload anonymous study history

Then:

- History and local-only storage guidance are restored

<a id="study-session-25"></a>

### STUDY-SESSION-25 Resumes the newer active session despite clock skew on an ended session

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- An ended session has a later device time than a newer active session

When:

- Continue the deck

Then:

- The newer active session resumes at its saved position

<a id="study-session-28"></a>

### STUDY-SESSION-28 Excludes an explicitly ended unfinished session from completions

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- An account is studying an unfinished session

When:

- End the current session and open study history

Then:

- No completion is counted and the session cannot be continued

<a id="study-session-29"></a>

### STUDY-SESSION-29 Excludes unfinished study of a deleted deck from completions

カテゴリ: `batch`

区分: 正常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- A deck has an unfinished study session

When:

- Delete the deck and open study history

Then:

- Deleted unfinished study adds no completion and cannot be resumed

<a id="study-session-27"></a>

### STUDY-SESSION-27 Retains the previous position after a failed Restart and permits retry

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`study-session-middle`](./fixture/study-session-middle.yaml)
- The next attempt to replace an unfinished study session will be rejected

When:

- Restart the deck and attempt to save a new session

Then:

- The failure leaves the original session available

When:

- Retry Restart after the saving failure is removed

Then:

- A new session starts at the beginning
