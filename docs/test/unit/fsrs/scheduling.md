# FSRS Scheduling Unit テスト仕様書

## 目的

Check FSRS scheduling, state transitions and validation against the reference algorithm. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-FSRS-SCHEDULING-01 | write | 正常系 | [Schedule an unrated card from its first rating](#unit-fsrs-scheduling-01) |
| UNIT-FSRS-SCHEDULING-02 | write | 正常系 | [Update the learning phase and lapse count at the due time](#unit-fsrs-scheduling-02) |
| UNIT-FSRS-SCHEDULING-03 | write | 正常系 | [Continue restored history with the same schedule as uninterrupted learning](#unit-fsrs-scheduling-03) |
| UNIT-FSRS-SCHEDULING-04 | write | 異常系 | [Reject an invalid answer time or prior learning state](#unit-fsrs-scheduling-04) |
| UNIT-FSRS-SCHEDULING-05 | write | 異常系 | [Schedule from the last review when the answer time is earlier](#unit-fsrs-scheduling-05) |
| UNIT-FSRS-SCHEDULING-06 | write | 正常系 | [Count the nearest number of elapsed days across a UTC date change](#unit-fsrs-scheduling-06) |

<a id="unit-fsrs-scheduling-01"></a>

### UNIT-FSRS-SCHEDULING-01 Schedule an unrated card from its first rating

カテゴリ: `write`

区分: 正常系

Given:

- An unrated card has no learning state at t0 (2026-09-22 00:00 UTC).

When:

- Answer again, hard, good or easy at t0.

Then:

- Easy starts review. Again, Hard and Good start learning. Every grade sets one review and zero lapses with a later due time.
- The same input reproduces the reference state with positive stability and difficulty from 1 to 10.

<a id="unit-fsrs-scheduling-02"></a>

### UNIT-FSRS-SCHEDULING-02 Update the learning phase and lapse count at the due time

カテゴリ: `write`

区分: 正常系

Given:

- A card is learning, reviewing or relearning. The last learning step follows a first Good.

| Before | Grade | After | Additional lapses |
| --- | --- | --- | --- |
| learning | again | learning | 0 |
| learning | easy | review | 0 |
| learning, last step | hard | learning | 0 |
| learning, last step | good | review | 0 |
| review | again | relearning | 1 |
| review | hard / good / easy | review | 0 |
| relearning | again | relearning | 0 |
| relearning | good / easy | review | 0 |

When:

- Apply each grade at the previous due time.

Then:

- The state and lapse count follow the table, reviews increase by one and the input stays unchanged.

<a id="unit-fsrs-scheduling-03"></a>

### UNIT-FSRS-SCHEDULING-03 Continue restored history with the same schedule as uninterrupted learning

カテゴリ: `write`

区分: 正常系

Given:

- A prior history has been restored.

| History | Grade | Time |
| --- | --- | --- |
| None | again | t0 + 1 day |
| again | hard | Previous due + 1 day |
| again → hard | easy | Previous due + 1 day |
| again → hard → easy | again | Previous due + 1 day |
| again → hard → easy → again | good | Previous due + 1 day |
| good | good | Previous due + 1 day |
| good | hard | Previous due + 1 day |

When:

- Apply the next rating.

Then:

- The state equals uninterrupted reference learning and the input is unchanged.

<a id="unit-fsrs-scheduling-04"></a>

### UNIT-FSRS-SCHEDULING-04 Reject an invalid answer time or prior learning state

カテゴリ: `write`

区分: 異常系

Given:

- A timestamp or prior state is invalid.

| Invalid input | Value | Other conditions |
| --- | --- | --- |
| Time | -1, NaN, t0 + 0.5 | New card |
| Stability | 0 | Reviewed card at due time |
| Difficulty | 11 | Reviewed card at due time |
| Lapses | 4 for 3 reviews | Reviewed card at due time |

When:

- Submit a good rating.

Then:

- The rating is rejected and the original state remains unchanged.

<a id="unit-fsrs-scheduling-05"></a>

### UNIT-FSRS-SCHEDULING-05 Schedule from the last review when the answer time is earlier

カテゴリ: `write`

区分: 異常系

Given:

- Another device with a clock ahead reviewed the card at 00:30 UTC on the next day.

| Answer time | Last review |
| --- | --- |
| t0 + 1 day - 1 min | t0 + 1 day + 30 min |

When:

- Answer at 23:59 UTC on the earlier day.

Then:

- The state equals answering at the last review time and the input is unchanged.

<a id="unit-fsrs-scheduling-06"></a>

### UNIT-FSRS-SCHEDULING-06 Count the nearest number of elapsed days across a UTC date change

カテゴリ: `write`

区分: 正常系

Given:

- A new card was first rated at 23:55 UTC, five minutes before the UTC date changes.

| First rating | Time since the first rating | Days counted | Days until the next review |
| --- | --- | --- | --- |
| good | 11 min | 0 | 2 |
| good | 12 hours - 1 ms | 0 | 2 |
| good | 12 hours | 1 | 7 |
| good | 23 hours 45 min | 1 | 7 |
| easy | 11 min | 0 | 9 |
| easy | 23 hours 45 min | 1 | 13 |

When:

- Rate it good after the listed time.

Then:

- The next review follows the table and the state equals a reference rating after the counted days.
