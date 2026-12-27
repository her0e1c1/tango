# FSRS Classification Unit テスト仕様書

## 目的

Check how new cards and exact review boundaries affect eligibility. [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-FSRS-CLASSIFICATION-01 | read | 正常系 | [Classifies explicit absence as new](#unit-fsrs-classification-01) |
| UNIT-FSRS-CLASSIFICATION-02 | read | 正常系 | [Become due at the exact review deadline](#unit-fsrs-classification-02) |
| UNIT-FSRS-CLASSIFICATION-03 | read | 異常系 | [Reject missing or malformed learning states](#unit-fsrs-classification-03) |
| UNIT-FSRS-CLASSIFICATION-04 | read | 異常系 | [Reject invalid reference times for new and reviewed cards](#unit-fsrs-classification-04) |

<a id="unit-fsrs-classification-01"></a>

### UNIT-FSRS-CLASSIFICATION-01 Classifies explicit absence as new

カテゴリ: `read`

区分: 正常系

Given:

- A card has an explicit null learning state.

When:

- Classify the card.

Then:

- It is new.

<a id="unit-fsrs-classification-02"></a>

### UNIT-FSRS-CLASSIFICATION-02 Become due at the exact review deadline

カテゴリ: `read`

区分: 正常系

Given:

- The card has a learning, review or relearning deadline.

| Reference time | Result |
| --- | --- |
| 1 ms before due | future |
| Due time | due |
| 1 ms after due | due |

When:

- Compare the reference time to its due time.

Then:

- Eligibility changes exactly at the deadline.

<a id="unit-fsrs-classification-03"></a>

### UNIT-FSRS-CLASSIFICATION-03 Reject missing or malformed learning states

カテゴリ: `read`

区分: 異常系

Given:

- The state is undefined, an empty object, or a reviewed card with a NaN deadline.

When:

- Classify the card.

Then:

- The state is rejected.

<a id="unit-fsrs-classification-04"></a>

### UNIT-FSRS-CLASSIFICATION-04 Reject invalid reference times for new and reviewed cards

カテゴリ: `read`

区分: 異常系

Given:

- A new or reviewed Card is checked with a negative, NaN, or fractional reference time.

When:

- Classify the Card at each invalid reference time.

Then:

- Reject that time without changing the original learning state.
