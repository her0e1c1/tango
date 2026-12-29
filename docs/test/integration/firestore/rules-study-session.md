# Rules Study Session Firestore Integration テスト仕様書

## 目的

Check read and write access to private sessions and restrictions on changing ownership. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-RULES-STUDY-SESSION-01 | batch | 正常系 | [Allow owner session creation, reads, progress, and completion](#firestore-rules-study-session-01) |
| FIRESTORE-RULES-STUDY-SESSION-02 | batch | 異常系 | [Deny guest and foreign access to a session under a Deck with legacy isPublic](#firestore-rules-study-session-02) |
| FIRESTORE-RULES-STUDY-SESSION-03 | write | 異常系 | [Deny owner session transfer and physical deletion](#firestore-rules-study-session-03) |
| FIRESTORE-RULES-STUDY-SESSION-04 | write | 異常系 | [Requires server update times for studySession writes](#firestore-rules-study-session-04) |
| FIRESTORE-RULES-STUDY-SESSION-05 | write | 異常系 | [Deny malformed sessions and updates that change the studied Cards](#firestore-rules-study-session-05) |
| FIRESTORE-RULES-STUDY-SESSION-06 | write | 異常系 | [Keep how and when an ended session ended](#firestore-rules-study-session-06) |

<a id="firestore-rules-study-session-01"></a>

### FIRESTORE-RULES-STUDY-SESSION-01 Allow owner session creation, reads, progress, and completion

カテゴリ: `batch`

区分: 正常系

Given:

- The non-anonymous requester uid has a new session ID and two ordered Cards.

When:

- Create a private session owned by uid.

Then:

- Rules accept owner session creation.

When:

- Read the created session by document ID.

Then:

- Rules allow the owner document read.

When:

- Query sessions restricted to owner uid.

Then:

- Rules allow the owner-scoped query.

When:

- Advance the session to its second Card.

Then:

- Rules accept the owner progress update.

When:

- Mark the session completed with an end timestamp.

Then:

- Rules accept the owner completion update.

<a id="firestore-rules-study-session-02"></a>

### FIRESTORE-RULES-STUDY-SESSION-02 Deny guest and foreign access to a session under a Deck with legacy isPublic

カテゴリ: `batch`

区分: 異常系

Given:

- An owner uid session refers to a Deck that keeps legacy isPublic: true. Rows use another account, an anonymous account with uid, or an unauthenticated visitor.

When:

- Read the private session by ID.

Then:

- Rules deny the session read.

When:

- Query sessions belonging to uid.

Then:

- Rules deny the private owner-scope query.

When:

- Create a new session claiming uid.

Then:

- Rules deny creation for the requester.

When:

- Update the existing session position.

Then:

- Rules deny the progress update.

When:

- Physically delete the existing session.

Then:

- Rules deny physical deletion.

<a id="firestore-rules-study-session-03"></a>

### FIRESTORE-RULES-STUDY-SESSION-03 Deny owner session transfer and physical deletion

カテゴリ: `write`

区分: 異常系

Given:

- The non-anonymous owner has created a session.

When:

- Change the session UID to another-user.

Then:

- Rules reject ownership transfer.

When:

- Physically delete the owned session.

Then:

- Rules reject physical deletion even by the owner.

<a id="firestore-rules-study-session-04"></a>

### FIRESTORE-RULES-STUDY-SESSION-04 Requires server update times for studySession writes

カテゴリ: `write`

区分: 異常系

Given:

- Two independent clients have access to the same account.
- An owner write requires a trusted update time.

When:

- Attempt the timestamp variants through the shared write helper.

Then:

- The authorized write has a saved Timestamp.

<a id="firestore-rules-study-session-05"></a>

### FIRESTORE-RULES-STUDY-SESSION-05 Deny malformed sessions and updates that change the studied Cards

カテゴリ: `write`

区分: 異常系

Given:

- The owner has an active two-Card session.

When:

- Create a session missing its study fields, with an unknown field, or ended without endedAt.

Then:

- Rules reject each create.

When:

- Change the Deck, the Card order, the creation time, or move the index outside the order.

Then:

- Rules reject each update.

When:

- Advance to the second Card as the control.

Then:

- Rules permit the position update.

<a id="firestore-rules-study-session-06"></a>

### FIRESTORE-RULES-STUDY-SESSION-06 Keep how and when an ended session ended

カテゴリ: `write`

区分: 異常系

Given:

- The owner has completed a two-Card session at 2000.

When:

- Mark it abandoned at 3000, abandoned with the same end time, or completed again at 3000.

Then:

- Rules reject each update.

When:

- Refresh only its last study time as the control.

Then:

- Rules permit the update, and the session stays completed at 2000.
