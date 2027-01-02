# Card Store Unit テスト仕様書

## 目的

Check card visibility by owner and deck and the effects of subscription notifications. [PLAYWRIGHT-CARD-LIST-42](../../integration/playwright/card-list.md#playwright-card-list-42) [ACCOUNT-04](../../e2e/account.md#account-04) [AGENTS](./AGENTS.md) [incremental-sync](../../integration/firestore/incremental-sync.md) [persistence](../../e2e/persistence.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-STORE-CARD-01 | state-change | 正常系 | [Receives the latest Card list after starting a fresh subscription](#unit-store-card-01) |
| UNIT-STORE-CARD-02 | scope-reset | 正常系 | [Clears populated and empty received Card lists](#unit-store-card-02) |
| UNIT-STORE-CARD-03 | visibility | 正常系 | [Updates Card references when the available Deck or owner changes](#unit-store-card-03) |
| UNIT-STORE-CARD-04 | state-change | 正常系 | [Waits for creation notification and preserves another Card](#unit-store-card-04) |
| UNIT-STORE-CARD-05 | state-change | 異常系 | [Preserves received Cards after a subscription failure](#unit-store-card-05) |
| UNIT-STORE-CARD-06 | state-change | 正常系 | [Replaces edited Card content only after its notification](#unit-store-card-06) |
| UNIT-STORE-CARD-07 | state-change | 正常系 | [Removes a deleted Card after its tombstone notification](#unit-store-card-07) |
| UNIT-STORE-CARD-08 | visibility | 正常系 | [Lists row-numbered Cards in row order](#unit-store-card-08) |
| UNIT-STORE-CARD-09 | state-change | 正常系 | [Keeps a Card that leaves a regular account's later result](#unit-store-card-09) |
| UNIT-STORE-CARD-10 | state-change | 正常系 | [Removes a Card that leaves an anonymous account's later result](#unit-store-card-10) |

<a id="unit-store-card-01"></a>

### UNIT-STORE-CARD-01 Receives the latest Card list after starting a fresh subscription

カテゴリ: `state-change`

区分: 正常系

Given:

- The model of a regular or an anonymous account contains the previous Card list and has a visible owning Deck.

| Prior cards | New result |
| --- | --- |
| None | A, B |
| A with old front, B | A with new front, C |
| A, B | None |

When:

- Start the owner's subscription and receive its initial complete result.

Then:

- Only the newly received Cards and their current contents are available.

<a id="unit-store-card-02"></a>

### UNIT-STORE-CARD-02 Clears populated and empty received Card lists

カテゴリ: `scope-reset`

区分: 正常系

Given:

- A subscription has received Cards belonging to the visible Deck.

When:

- Clear the Card model twice.

Then:

- Neither the list nor individual lookups expose a previous Card.

<a id="unit-store-card-03"></a>

### UNIT-STORE-CARD-03 Updates Card references when the available Deck or owner changes

カテゴリ: `visibility`

区分: 正常系

Given:

- The initial Card and Deck lists are empty.
- Available decks and card owners can change.
- The visible deck is owned by a, owned by b or absent.

| Available deck | Visible card |
| --- | --- |
| X by a | A |
| X by b | B |
| None | None |

When:

- Change the available deck or owner.

Then:

- Only cards belonging to a visible deck and the same owner are accessible.

Given:

- The initial Card and Deck lists are empty.
- Only a foreign-owner Card exists in the visible Deck.

When:

- A matching-owner value is acquired.

Then:

- The availability hint becomes true.

When:

- The Deck becomes unavailable while the Card stays cached.

Then:

- Hidden Cards do not count as available.

<a id="unit-store-card-04"></a>

### UNIT-STORE-CARD-04 Waits for creation notification and preserves another Card

カテゴリ: `state-change`

区分: 正常系

Given:

- Only B has been received, with customized question, answer, and tags.

When:

- Create A before receiving its subscription notification.

Then:

- Only B remains visible with its original contents.

When:

- Receive created A and unchanged B.

Then:

- Both Cards appear exactly once with the notified contents.

<a id="unit-store-card-05"></a>

### UNIT-STORE-CARD-05 Preserves received Cards after a subscription failure

カテゴリ: `state-change`

区分: 異常系

Given:

- A and B have distinct customized content and tags.

When:

- The external subscription reports an error before another result arrives.

Then:

- Both Cards remain available and the failure is reported without completion.

<a id="unit-store-card-06"></a>

### UNIT-STORE-CARD-06 Replaces edited Card content only after its notification

カテゴリ: `state-change`

区分: 正常系

Given:

- A and B have been received with distinct non-default content and tags.

When:

- Edit A before receiving the updated data source result.

Then:

- The previous contents of A and B remain visible.

When:

- Receive edited A and unchanged B.

Then:

- A appears once with edited content and B retains all original values.

<a id="unit-store-card-07"></a>

### UNIT-STORE-CARD-07 Removes a deleted Card after its tombstone notification

カテゴリ: `state-change`

区分: 正常系

Given:

- A and B have distinct content and both belong to the visible Deck.

When:

- Delete A before its subscription result is delivered.

Then:

- Both previous Cards remain available until that result arrives.

When:

- Receive A's deletion and unchanged B.

Then:

- Only B remains and A cannot be individually retrieved.

<a id="unit-store-card-08"></a>

### UNIT-STORE-CARD-08 Lists row-numbered Cards in row order

カテゴリ: `visibility`

区分: 正常系

Given:

- Rows 1, 2, and 10 of an imported file, received in a different order.

When:

- Receive the Cards from the subscription.

Then:

- The Cards follow the row numbers, not the character order of their IDs.

<a id="unit-store-card-09"></a>

### UNIT-STORE-CARD-09 Keeps a Card that leaves a regular account's later result

カテゴリ: `state-change`

区分: 正常系

Given:

- A regular account has received A and B.

When:

- Receive a changed A while B leaves the result without being deleted.

Then:

- A is updated and B remains available, because only a deletion notification removes a Card.

<a id="unit-store-card-10"></a>

### UNIT-STORE-CARD-10 Removes a Card that leaves an anonymous account's later result

カテゴリ: `state-change`

区分: 正常系

Given:

- An anonymous account has received A and B.

When:

- Receive a changed A while B leaves the result.

Then:

- Only the updated A is available, because the result is the complete local list.
