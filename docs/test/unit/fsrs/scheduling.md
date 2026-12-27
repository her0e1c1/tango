# FSRS Scheduling Unit テスト仕様書

## 目的

Check FSRS scheduling, state transitions and validation against the reference algorithm. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-FSRS-SCHEDULING-01 | write | 正常系 | [Answer again, hard, good or easy at t0](#unit-fsrs-scheduling-01) |
| UNIT-FSRS-SCHEDULING-02 | write | 正常系 | [Apply each grade at the previous due time](#unit-fsrs-scheduling-02) |
| UNIT-FSRS-SCHEDULING-03 | write | 正常系 | [Apply the next rating](#unit-fsrs-scheduling-03) |
| UNIT-FSRS-SCHEDULING-04 | write | 異常系 | [Submit a good rating](#unit-fsrs-scheduling-04) |

<a id="unit-fsrs-scheduling-01"></a>

### UNIT-FSRS-SCHEDULING-01 Answer again, hard, good or easy at t0

カテゴリ: `write`

区分: 正常系

Given:

- An unrated card has no learning state.

When:

- Answer again, hard, good or easy at t0.

Then:

- The first rating sets one review and zero lapses, schedules a later review and matches the reference state.

<a id="unit-fsrs-scheduling-02"></a>

### UNIT-FSRS-SCHEDULING-02 Apply each grade at the previous due time

カテゴリ: `write`

区分: 正常系

Given:

- A card is learning, reviewing or relearning.

| Before | Grade | After | Additional lapses |
| --- | --- | --- | --- |
| learning | again | learning | 0 |
| learning | easy | review | 0 |
| review | again | relearning | 1 |
| review | hard / good / easy | review | 0 |
| relearning | again | relearning | 0 |
| relearning | good / easy | review | 0 |

When:

- Apply each grade at the previous due time.

Then:

- The state and lapse count follow the table, reviews increase by one and the input stays unchanged.

<a id="unit-fsrs-scheduling-03"></a>

### UNIT-FSRS-SCHEDULING-03 Apply the next rating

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

When:

- Apply the next rating.

Then:

- The state equals uninterrupted reference learning and the input is unchanged.

<a id="unit-fsrs-scheduling-04"></a>

### UNIT-FSRS-SCHEDULING-04 Submit a good rating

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
