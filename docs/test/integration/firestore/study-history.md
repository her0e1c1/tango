# Study History Firestore Integration テスト仕様書

## 目的

Check bounded history queries, live updates, period and deck filters and offline results. [STUDY-SESSION-09](../../e2e/study-session.md#study-session-09) [STUDY-SESSION-12](../../e2e/study-session.md#study-session-12) [AGENTS](./AGENTS.md#共通前提) [incremental-sync](./incremental-sync.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-STUDY-HISTORY-01 | batch | 正常系 / 異常系 | [Reads period and Deck filters online and from cache](#firestore-study-history-01) |
| FIRESTORE-STUDY-HISTORY-02 | read | 正常系 / 異常系 | [Reads bounded answers in stable order with source metadata](#firestore-study-history-02) |
| FIRESTORE-STUDY-HISTORY-03 | read | 異常系 | [Rejects invalid bounds and foreign owners before subscribing](#firestore-study-history-03) |
| FIRESTORE-STUDY-HISTORY-04 | batch | 正常系 | [Streams local writes, acknowledgements and remote changes until stopped](#firestore-study-history-04) |
| FIRESTORE-STUDY-HISTORY-05 | read | 正常系 | [Maintains bounded live answer history independently for each Deck and period](#firestore-study-history-05) |
| FIRESTORE-STUDY-HISTORY-06 | read | 正常系 | [Delivers answers arriving during initial history subscription without loss or duplication](#firestore-study-history-06) |

<a id="firestore-study-history-01"></a>

### FIRESTORE-STUDY-HISTORY-01 Reads period and Deck filters online and from cache

カテゴリ: `batch`

区分: 正常系 / 異常系

Given:

- Each one-card session has a unique ID. The requested period is [start, start + 1) in Unix milliseconds.

| Deck | Count | startedAt | endedAt | endReason |
| --- | --- | --- | --- | --- |
| Selected | 130 | start | null | null |
| Other | 1 | start | start | completed |
| Selected | 1 | start - 1 | start | completed |
| Selected | 1 | start - 1 | start | abandoned |
| Selected | 1 | start + 1 | start + 1 | completed |

When:

- Subscribe to the requested owner, period, Deck, and metric.

Then:

- Wait for the requested cache/server snapshot or propagate its error.

When:

- Read starts and completions across both decks, then for the selected deck alone.

Then:

- Starts use the start time and completions use the end time. Abandoned sessions do not count as completed.

| Metric | Deck | Expected server records |
| --- | --- | --- |
| Started | All | 131 |
| Completed | All | One from each deck |
| Started | Selected | 130 active sessions started at start |
| Completed | Selected | One session started at start - 1 and completed at start |

When:

- Disconnect the synchronized client.
- Read starts and completions for the selected deck offline.

Then:

- The cache supplies 130 starts and one completion.

When:

- Replace the owner's subscriptions with subscriptions for another UID.

Then:

- The rejected history subscription reports permission-denied.

<a id="firestore-study-history-02"></a>

### FIRESTORE-STUDY-HISTORY-02 Reads bounded answers in stable order with source metadata

カテゴリ: `read`

区分: 正常系 / 異常系

Given:

- The requested period has several answers including ties.
- The Rules reject an invalid rating, so seed that answer with Rules disabled as data saved before them.

| Source | Conditions |
| --- | --- |
| Server | All decks or one, limits of 2 and 10 |
| Signed-in offline | History cached for the requested dates |
| Anonymous | Personal history cached |
| Uncached dates | Offline, no local records |

When:

- Read answer history from the prepared server fixtures.

Then:

- The server returns d, c, b and a in order, one invalid record, no pending writes and no truncation.

When:

- Query without a Deck constraint inside the following assertion.

Then:

- Include all five valid answers in the requested period.

When:

- Query with a limit of two documents.

Then:

- Report truncation and the invalid document while returning only the valid answer.

When:

- Query the independent millisecond-precision period.

Then:

- Preserve the answer's identifiers, rating and exact millisecond time.

When:

- Read the bounded history for each source.
- Read answer history from cache while offline.

Then:

- Return the same records as the server read with a cache source.

Given:

- The same cached history is available to the application's anonymous-account path.

When:

- Read through that path inside the following assertion.

Then:

- Return the cached records without changing their source.

When:

- Read a period absent from cache inside the following assertion.

Then:

- Return an empty, non-truncated cache result.

<a id="firestore-study-history-03"></a>

### FIRESTORE-STUDY-HISTORY-03 Rejects invalid bounds and foreign owners before subscribing

カテゴリ: `read`

区分: 異常系

Given:

- The requested scope has an invalid filter or owner.

| Invalid filter | Examples |
| --- | --- |
| Owner | Empty or different UID |
| Deck | Empty ID |
| Period | Reversed, equal or non-finite bounds |
| Limit | 0, fractional or 1001 |

When:

- Start the history subscription.

Then:

- Invalid requests are rejected before delivery.

<a id="firestore-study-history-04"></a>

### FIRESTORE-STUDY-HISTORY-04 Streams local writes, acknowledgements and remote changes until stopped

カテゴリ: `batch`

区分: 正常系

Given:

- Two clients share a single deck and a one-millisecond history range.
- Subscribe to the initially empty answer-history scope.
- Confirm the receiving subscription has synchronized with the empty server result.

When:

- Disconnect the receiving client.
- Save a new answer while offline.

Then:

- The cache shows a pending Good answer.

When:

- Reconnect and wait for the write to commit.

Then:

- The server confirms the Good answer with no pending writes.

When:

- Add an Easy answer from the second client.

Then:

- The server reports both answers including the new Easy rating.

When:

- Unsubscribe and save an Again answer on the second client.

Then:

- An independent listener sees the new answer, while the stopped listener keeps its two results and receives no errors.

<a id="firestore-study-history-05"></a>

### FIRESTORE-STUDY-HISTORY-05 Maintains bounded live answer history independently for each Deck and period

カテゴリ: `read`

区分: 正常系

Given:

- Two independent clients have access to the same account.
- Independent history limits are 2 and 1000 records. Save one answer and synchronize the selected-Deck, all-Deck, and past-period history scopes.

When:

- Add limit + 3 same-time answers, one backdated answer at 1000 milliseconds, and an answer for another Deck at 5000 milliseconds.

Then:

- Each scope keeps its newest matching records and reports whether older matches were truncated.

When:

- Add another answer in the earlier period.

Then:

- The earlier-period update leaves the current bounded history unchanged.

When:

- Add the newest answer in the current period.

Then:

- Each scope keeps its newest matching records and reports whether older matches were truncated.

<a id="firestore-study-history-06"></a>

### FIRESTORE-STUDY-HISTORY-06 Delivers answers arriving during initial history subscription without loss or duplication

カテゴリ: `read`

区分: 正常系

Given:

- Two independent clients have access to the same account.
- Independent history subscriptions start with no saved answers or one initial answer at 3000 milliseconds. Both receive another answer at 2000 milliseconds during subscription.

When:

- Start the listener with or without existing answers.

Then:

- No incoming answer is lost or duplicated.
