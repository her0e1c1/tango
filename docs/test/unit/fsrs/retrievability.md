# FSRS Retrievability Unit テスト仕様書

## 目的

Check recall probability for elapsed time and stability, including invalid inputs. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-FSRS-RETRIEVABILITY-01 | read | 正常系 | [Return full recall up to the last review time](#unit-fsrs-retrievability-01) |
| UNIT-FSRS-RETRIEVABILITY-02 | read | 正常系 | [Continuously reflects fractional days](#unit-fsrs-retrievability-02) |
| UNIT-FSRS-RETRIEVABILITY-03 | read | 正常系 | [Reflects stability relative to ninety percent retention](#unit-fsrs-retrievability-03) |
| UNIT-FSRS-RETRIEVABILITY-04 | read | 異常系 | [Reject invalid times and zero stability when estimating recall](#unit-fsrs-retrievability-04) |

<a id="unit-fsrs-retrievability-01"></a>

### UNIT-FSRS-RETRIEVABILITY-01 Return full recall up to the last review time

カテゴリ: `read`

区分: 正常系

Given:

- A reviewed card has a known last review time.

When:

- Calculate recall at the last review and one millisecond before it.

Then:

- Both results are 100%.

<a id="unit-fsrs-retrievability-02"></a>

### UNIT-FSRS-RETRIEVABILITY-02 Continuously reflects fractional days

カテゴリ: `read`

区分: 正常系

Given:

- A reviewed Card has stability ten days and elapsed times of six hours, twelve hours, one day minus a millisecond, and one day.

When:

- Calculate recall at each elapsed time.

Then:

- Each finite probability is between zero and one, matches the reference curve, and decreases from the preceding value.

When:

- Compare recall one millisecond before and exactly at the one-day boundary.

Then:

- The difference is less than one millionth without rounding elapsed time to whole days.

<a id="unit-fsrs-retrievability-03"></a>

### UNIT-FSRS-RETRIEVABILITY-03 Reflects stability relative to ninety percent retention

カテゴリ: `read`

区分: 正常系

Given:

- Reviewed Cards have stability values of five, ten, and twenty days.

When:

- Calculate each Card's recall ten days after its last review.

Then:

- Every probability is finite and between zero and one. Recall is below, at, or above ninety percent for the respective stability.

<a id="unit-fsrs-retrievability-04"></a>

### UNIT-FSRS-RETRIEVABILITY-04 Reject invalid times and zero stability when estimating recall

カテゴリ: `read`

区分: 異常系

Given:

- The reference time or stability is invalid.

| Invalid input | Values | Other conditions |
| --- | --- | --- |
| Time | -1, NaN, t0 + 0.5 | Reviewed card |
| Stability | 0 | Reviewed card at t0 + 1 day |

When:

- Estimate recall.

Then:

- The invalid input is rejected and the original state remains unchanged.
