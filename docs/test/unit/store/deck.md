# Deck Store Unit テスト仕様書

## 目的

Check which deck changes readers can observe before and after a subscription update. [CARD-LIST-ACTIONS-01](../../e2e/card-list-actions.md#card-list-actions-01) [ACCOUNT-04](../../e2e/account.md#account-04) [AGENTS](./AGENTS.md) [incremental-sync](../../integration/firestore/incremental-sync.md) [persistence](../../e2e/persistence.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-STORE-DECK-01 | state-change | 正常系 | [Replaces previous Decks with the latest subscription result](#unit-store-deck-01) |
| UNIT-STORE-DECK-02 | scope-reset | 正常系 | [Clears an empty or populated Deck list](#unit-store-deck-02) |
| UNIT-STORE-DECK-03 | state-change | 正常系 | [Waits for the creation notification while preserving another Deck](#unit-store-deck-03) |
| UNIT-STORE-DECK-04 | state-change | 異常系 | [Retains received Decks when the subscription reports an error](#unit-store-deck-04) |
| UNIT-STORE-DECK-05 | state-change | 正常系 | [Waits for edited Deck content before replacing the received value](#unit-store-deck-05) |
| UNIT-STORE-DECK-06 | state-change | 正常系 | [Removes a deleted Deck only after its notification](#unit-store-deck-06) |

<a id="unit-store-deck-01"></a>

### UNIT-STORE-DECK-01 Replaces previous Decks with the latest subscription result

カテゴリ: `state-change`

区分: 正常系

Given:

- The subscription has received the previous Decks.

| Prior decks | New result |
| --- | --- |
| None | A, B |
| A with old name, B | Renamed A, C |
| A, B | None |

When:

- The data source publishes the latest complete Deck result.

Then:

- Only the current IDs and their current contents are available.

<a id="unit-store-deck-02"></a>

### UNIT-STORE-DECK-02 Clears an empty or populated Deck list

カテゴリ: `scope-reset`

区分: 正常系

Given:

- The current subscription has received these Decks.

When:

- Clear the Deck model twice.

Then:

- Previously received Decks are unavailable and repeated clearing succeeds.

<a id="unit-store-deck-03"></a>

### UNIT-STORE-DECK-03 Waits for the creation notification while preserving another Deck

カテゴリ: `state-change`

区分: 正常系

Given:

- Only B has been received, with customized name and filtering conditions.

When:

- Create A without receiving its new subscription result yet.

Then:

- The write response leaves the received list unchanged.

When:

- The subscription receives A and unchanged B.

Then:

- Both Decks are available exactly once with the notified contents.

<a id="unit-store-deck-04"></a>

### UNIT-STORE-DECK-04 Retains received Decks when the subscription reports an error

カテゴリ: `state-change`

区分: 異常系

Given:

- A and B have different customized names and filters.

When:

- The external subscription fails before another result arrives.

Then:

- Received contents remain intact and failure is reported without normal completion.

<a id="unit-store-deck-05"></a>

### UNIT-STORE-DECK-05 Waits for edited Deck content before replacing the received value

カテゴリ: `state-change`

区分: 正常系

Given:

- A and B have already been received with different customized filters.

When:

- Edit A while withholding the corresponding subscription result.

Then:

- Both previously received Decks remain unchanged.

When:

- The subscription publishes edited A and unchanged B.

Then:

- A is replaced once and B retains every customized value.

<a id="unit-store-deck-06"></a>

### UNIT-STORE-DECK-06 Removes a deleted Deck only after its notification

カテゴリ: `state-change`

区分: 正常系

Given:

- A and B have been received with distinct names and filters.

When:

- Delete A before its new subscription result arrives.

Then:

- Both received Decks remain available until the notification.

When:

- The data source publishes A's tombstone with unchanged B.

Then:

- Only B remains, with its original content and filters.
