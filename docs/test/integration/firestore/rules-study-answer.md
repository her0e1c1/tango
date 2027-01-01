# Rules Study Answer Firestore Integration テスト仕様書

## 目的

Check authorization and immutability of private answer history. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-RULES-STUDY-ANSWER-01 | batch | 正常系 | [Allow atomic first and final owner answer batches](#firestore-rules-study-answer-01) |
| FIRESTORE-RULES-STUDY-ANSWER-02 | write | 正常系 | [Allow owner answer creation independently of application sequencing](#firestore-rules-study-answer-02) |
| FIRESTORE-RULES-STUDY-ANSWER-03 | write | 異常系 | [Deny saved answer updates and physical deletion](#firestore-rules-study-answer-03) |
| FIRESTORE-RULES-STUDY-ANSWER-04 | batch | 異常系 | [Deny foreign and anonymous answer reads and batches](#firestore-rules-study-answer-04) |
| FIRESTORE-RULES-STUDY-ANSWER-05 | write | 異常系 | [Requires server update times for studyAnswer writes](#firestore-rules-study-answer-05) |
| FIRESTORE-RULES-STUDY-ANSWER-06 | write | 異常系 | [Deny malformed answer creation](#firestore-rules-study-answer-06) |

<a id="firestore-rules-study-answer-01"></a>

### FIRESTORE-RULES-STUDY-ANSWER-01 Allow atomic first and final owner answer batches

カテゴリ: `batch`

区分: 正常系

Given:

- Seed the owner's private Deck, two active Cards, and an unfinished ordered session.
- The non-anonymous owner will answer both Cards in order.
- Prepare the current Card answer, FSRS, and session update. The final iteration also supplies completion metadata.

When:

- Commit the first or final Card answer, FSRS, and session changes in one batch.

Then:

- Rules accept each complete owner batch, including final-session completion.

When:

- Read the answer saved by that batch as its owner.

Then:

- Rules allow the owner to read the newly saved answer.

<a id="firestore-rules-study-answer-02"></a>

### FIRESTORE-RULES-STUDY-ANSWER-02 Allow owner answer creation independently of application sequencing

カテゴリ: `write`

区分: 正常系

Given:

- Seed the owner's private Deck, two active Cards, and an unfinished ordered session.
- The owner is still on the first Card.

When:

- Create a standalone answer for the final Card without updating session progress.

Then:

- Rules accept the standalone owner answer without enforcing Card order.

Given:

- Mark the session completed before preparing another standalone answer.

When:

- Create another final-Card answer under a different answer ID.

Then:

- Rules accept the additional owner answer after session completion.

<a id="firestore-rules-study-answer-03"></a>

### FIRESTORE-RULES-STUDY-ANSWER-03 Deny saved answer updates and physical deletion

カテゴリ: `write`

区分: 異常系

Given:

- Seed the owner's private Deck, two active Cards, and an unfinished ordered session.
- An answer belonging to the non-anonymous owner already exists.

When:

- Change the saved answer rating to again.

Then:

- Rules reject updates to existing answer history.

When:

- Physically delete the saved answer.

Then:

- Rules reject physical deletion of answer history.

<a id="firestore-rules-study-answer-04"></a>

### FIRESTORE-RULES-STUDY-ANSWER-04 Deny foreign and anonymous answer reads and batches

カテゴリ: `batch`

区分: 異常系

Given:

- Seed the owner's private Deck, two active Cards, and an unfinished ordered session.
- The Deck, Cards, session, and saved answer belong to owner. Rows use another account or an anonymous account with owner UID.

When:

- Read the existing private answer.

Then:

- Rules deny the private answer read.

Given:

- Prepare an answer batch that also modifies Card FSRS and session position.

When:

- Commit the prepared batch as the foreign or anonymous requester.

Then:

- Rules reject the complete answer batch in both requester rows.

When:

- The non-anonymous owner commits the same batch.

Then:

- Rules accept it, so only the requester caused the rejection.

<a id="firestore-rules-study-answer-05"></a>

### FIRESTORE-RULES-STUDY-ANSWER-05 Requires server update times for studyAnswer writes

カテゴリ: `write`

区分: 異常系

Given:

- Two independent clients have access to the same account.
- An owner write requires a trusted update time.

When:

- Attempt the timestamp variants through the shared write helper.

Then:

- The authorized write has a saved Timestamp.

<a id="firestore-rules-study-answer-06"></a>

### FIRESTORE-RULES-STUDY-ANSWER-06 Deny malformed answer creation

カテゴリ: `write`

区分: 異常系

Given:

- Seed the owner's private Deck, two active Cards, and an unfinished ordered session.
- The owner can create answers.

When:

- Create an answer with missing or unknown fields, an unknown rating or type, a text time, or an empty Card ID.

Then:

- Rules reject each create.

When:

- Create a valid answer as the control.

Then:

- Rules permit it.
