# Study Actions E2E テスト仕様書

## 目的

Check grading, skipping and saving answers during connected and offline study.

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| STUDY-ACTIONS-01 | write | 正常系 | [Saves a good answer and progress and advances to the next Card](#study-actions-01) |
| STUDY-ACTIONS-11 | write | 正常系 | [Saves one answer after reconnecting and rejects additional offline ratings](#study-actions-11) |
| STUDY-ACTIONS-05 | write | 異常系 | [Keeps saved progress and continues after an answer history failure](#study-actions-05) |

<a id="study-actions-01"></a>

### STUDY-ACTIONS-01 Saves a good answer and progress and advances to the next Card

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-start`](./fixture/study-session-start.yaml)
- A remote study session with an unanswered current card

When:

- Rate the current card Good

Then:

- One good answer for the current card, its progress and the next position are saved
- The current card keeps its text, tags, deck and creation time

<a id="study-actions-11"></a>

### STUDY-ACTIONS-11 Saves one answer after reconnecting and rejects additional offline ratings

カテゴリ: `write`

区分: 正常系

Given:

- Fixture: [`study-session-start`](./fixture/study-session-start.yaml)
- A linked user's loaded study session is disconnected

When:

- Rate Good and attempt another rating while its save is pending

Then:

- Saving stays pending and the remote result has not advanced

When:

- Reconnect and reload after the pending save completes

Then:

- One answer and the next saved position survive reload

<a id="study-actions-05"></a>

### STUDY-ACTIONS-05 Keeps saved progress and continues after an answer history failure

カテゴリ: `write`

区分: 異常系

Given:

- Fixture: [`study-session-start`](./fixture/study-session-start.yaml)
- A session whose next answer history write will fail

When:

- Rate the current card Easy

Then:

- The failure is reported while progress and position still save

When:

- Remove the fault and reload study

Then:

- The saved next card is restored

When:

- Rate the next card Easy

Then:

- The new answer saves once and study continues
