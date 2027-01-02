# Rules Card Firestore Integration テスト仕様書

## 目的

Check card ownership, valid study states, immutable fields and deletion restrictions. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-RULES-CARD-01 | read | 異常系 | [Deny foreign and guest reads of Cards under Decks that keep legacy isPublic](#firestore-rules-card-01) |
| FIRESTORE-RULES-CARD-02 | read | 正常系 | [Allow Card reads by the non-anonymous owner](#firestore-rules-card-02) |
| FIRESTORE-RULES-CARD-03 | write | 正常系 | [Allow Card creation by the non-anonymous owner](#firestore-rules-card-03) |
| FIRESTORE-RULES-CARD-04 | write | 正常系 | [Allow Card updates by the non-anonymous owner](#firestore-rules-card-04) |
| FIRESTORE-RULES-CARD-05 | write | 異常系 | [Deny Card physical deletion by the non-anonymous owner](#firestore-rules-card-05) |
| FIRESTORE-RULES-CARD-06 | read | 異常系 | [Deny Card reads by a different authenticated user](#firestore-rules-card-06) |
| FIRESTORE-RULES-CARD-07 | read | 異常系 | [Deny a different authenticated user reads of a Card under a Deck with legacy isPublic](#firestore-rules-card-07) |
| FIRESTORE-RULES-CARD-08 | write | 異常系 | [Deny Card creation by a different authenticated user](#firestore-rules-card-08) |
| FIRESTORE-RULES-CARD-09 | write | 異常系 | [Deny Card updates by a different authenticated user](#firestore-rules-card-09) |
| FIRESTORE-RULES-CARD-10 | write | 異常系 | [Deny Card physical deletion by a different authenticated user](#firestore-rules-card-10) |
| FIRESTORE-RULES-CARD-11 | write | 異常系 | [Deny Card creation by an anonymous account with the owner UID](#firestore-rules-card-11) |
| FIRESTORE-RULES-CARD-12 | write | 異常系 | [Deny Card updates by an anonymous account with the owner UID](#firestore-rules-card-12) |
| FIRESTORE-RULES-CARD-13 | write | 異常系 | [Deny Card physical deletion by an anonymous account with the owner UID](#firestore-rules-card-13) |
| FIRESTORE-RULES-CARD-14 | read | 正常系 / 異常系 | [Allow an anonymous user to read only Cards with the same UID](#firestore-rules-card-14) |
| FIRESTORE-RULES-CARD-15 | read | 異常系 | [Deny Card reads by an unauthenticated visitor](#firestore-rules-card-15) |
| FIRESTORE-RULES-CARD-16 | read | 異常系 | [Deny unauthenticated reads of a Card under a Deck with legacy isPublic](#firestore-rules-card-16) |
| FIRESTORE-RULES-CARD-17 | write | 異常系 | [Deny Card creation by an unauthenticated visitor](#firestore-rules-card-17) |
| FIRESTORE-RULES-CARD-18 | write | 異常系 | [Deny Card updates by an unauthenticated visitor](#firestore-rules-card-18) |
| FIRESTORE-RULES-CARD-19 | write | 異常系 | [Deny Card physical deletion by an unauthenticated visitor](#firestore-rules-card-19) |
| FIRESTORE-RULES-CARD-20 | write | 異常系 | [Reject obsolete personal study fields on creation and update](#firestore-rules-card-20) |
| FIRESTORE-RULES-CARD-21 | write | 正常系 / 異常系 | [Allow owner FSRS writes while protecting Card identity](#firestore-rules-card-21) |
| FIRESTORE-RULES-CARD-22 | write | 正常系 / 異常系 | [Limit FSRS reads to the owner UID under a Deck with legacy isPublic and deny foreign and guest Card writes](#firestore-rules-card-22) |
| FIRESTORE-RULES-CARD-23 | write | 正常系 / 異常系 | [Validate FSRS map shape and ownership without numeric validation](#firestore-rules-card-23) |
| FIRESTORE-RULES-CARD-24 | write | 異常系 | [Prevent FSRS updates from recreating a physically deleted Card](#firestore-rules-card-24) |
| FIRESTORE-RULES-CARD-25 | write | 正常系 | [Allow owner tombstoning and edits that preserve Card deletion](#firestore-rules-card-25) |
| FIRESTORE-RULES-CARD-26 | write | 異常系 | [Deny clearing or omitting an existing Card tombstone](#firestore-rules-card-26) |
| FIRESTORE-RULES-CARD-27 | write | 異常系 | [Requires server update times for card writes](#firestore-rules-card-27) |
| FIRESTORE-RULES-CARD-28 | write | 異常系 | [Deny Card creation by the non-anonymous owner without an owned parent Deck](#firestore-rules-card-28) |
| FIRESTORE-RULES-CARD-29 | write | 異常系 | [Deny Card updates by the non-anonymous owner when the parent Deck is missing](#firestore-rules-card-29) |
| FIRESTORE-RULES-CARD-30 | write | 正常系 / 異常系 | [Validate Card field types and the embedded id](#firestore-rules-card-30) |

<a id="firestore-rules-card-01"></a>

### FIRESTORE-RULES-CARD-01 Deny foreign and guest reads of Cards under Decks that keep legacy isPublic

カテゴリ: `read`

区分: 異常系

Given:

- Another owner has active and deleted Decks that keep legacy isPublic: true, an active child of the deleted Deck, and deleted and active children of the active Deck.

When:

- Read the active Card under the deleted Deck as another user, anonymous user, or signed-out visitor.

Then:

- Rules deny access to another owner's Card in every requester row.

When:

- Read the deleted Card under the active Deck.

Then:

- Rules deny access to the deleted Card in every requester row.

When:

- Read the active Card under the active Deck.

Then:

- Rules deny access because legacy isPublic grants no read permission.

<a id="firestore-rules-card-02"></a>

### FIRESTORE-RULES-CARD-02 Allow Card reads by the non-anonymous owner

カテゴリ: `read`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. An existing Card belongs to uid.

When:

- Read the Card document through the Rules-enabled SDK.

Then:

- Rules authorize this Card read request.

<a id="firestore-rules-card-03"></a>

### FIRESTORE-RULES-CARD-03 Allow Card creation by the non-anonymous owner

カテゴリ: `write`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. The proposed Card document claims owner uid and the parent Deck belongs to uid.

When:

- Create the Card document through the Rules-enabled SDK.

Then:

- Rules authorize this Card create request.

<a id="firestore-rules-card-04"></a>

### FIRESTORE-RULES-CARD-04 Allow Card updates by the non-anonymous owner

カテゴリ: `write`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.

When:

- Update the Card document with frontText set to Updated.

Then:

- Rules authorize this Card update request.

<a id="firestore-rules-card-05"></a>

### FIRESTORE-RULES-CARD-05 Deny Card physical deletion by the non-anonymous owner

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. An existing Card belongs to uid.

When:

- Physically delete the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card physically delete request.

<a id="firestore-rules-card-06"></a>

### FIRESTORE-RULES-CARD-06 Deny Card reads by a different authenticated user

カテゴリ: `read`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Card belongs to uid.

When:

- Read the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card read request.

<a id="firestore-rules-card-07"></a>

### FIRESTORE-RULES-CARD-07 Deny a different authenticated user reads of a Card under a Deck with legacy isPublic

カテゴリ: `read`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Card belongs to uid and its parent Deck keeps legacy isPublic: true.

When:

- Read the Card document through the Rules-enabled SDK.

Then:

- Rules deny this Card read request.

<a id="firestore-rules-card-08"></a>

### FIRESTORE-RULES-CARD-08 Deny Card creation by a different authenticated user

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. The proposed Card document claims owner uid and the parent Deck belongs to uid.

When:

- Create the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card create request.

When:

- The non-anonymous owner sends the same create request.

Then:

- Rules accept it, so only the requester caused the rejection.

<a id="firestore-rules-card-09"></a>

### FIRESTORE-RULES-CARD-09 Deny Card updates by a different authenticated user

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.

When:

- Update the Card document with frontText set to Updated.

Then:

- Rules reject this Card update request.

When:

- The non-anonymous owner sends the same update request.

Then:

- Rules accept it, so only the requester caused the rejection.

<a id="firestore-rules-card-10"></a>

### FIRESTORE-RULES-CARD-10 Deny Card physical deletion by a different authenticated user

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Card belongs to uid.

When:

- Physically delete the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card physically delete request.

<a id="firestore-rules-card-11"></a>

### FIRESTORE-RULES-CARD-11 Deny Card creation by an anonymous account with the owner UID

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous account with the owner UID. The proposed Card document claims owner uid and the parent Deck belongs to uid.

When:

- Create the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card create request.

When:

- The non-anonymous owner sends the same create request.

Then:

- Rules accept it, so only the anonymous sign-in caused the rejection.

<a id="firestore-rules-card-12"></a>

### FIRESTORE-RULES-CARD-12 Deny Card updates by an anonymous account with the owner UID

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous account with the owner UID. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.

When:

- Update the Card document with frontText set to Updated.

Then:

- Rules reject this Card update request.

When:

- The non-anonymous owner sends the same update request.

Then:

- Rules accept it, so only the anonymous sign-in caused the rejection.

<a id="firestore-rules-card-13"></a>

### FIRESTORE-RULES-CARD-13 Deny Card physical deletion by an anonymous account with the owner UID

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous account with the owner UID. An existing Card belongs to uid.

When:

- Physically delete the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card physically delete request.

<a id="firestore-rules-card-14"></a>

### FIRESTORE-RULES-CARD-14 Allow an anonymous user to read only Cards with the same UID

カテゴリ: `read`

区分: 正常系 / 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous user uid. A Card belongs to uid, and another-user's Card sits under a Deck that keeps legacy isPublic: true.

When:

- Read the Card with the same UID.

Then:

- Rules authorize it because reads match the owner UID, not the sign-in provider.

When:

- Read another-user's Card under the Deck with legacy isPublic.

Then:

- Rules deny the read.

<a id="firestore-rules-card-15"></a>

### FIRESTORE-RULES-CARD-15 Deny Card reads by an unauthenticated visitor

カテゴリ: `read`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Card belongs to uid.

When:

- Read the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card read request.

<a id="firestore-rules-card-16"></a>

### FIRESTORE-RULES-CARD-16 Deny unauthenticated reads of a Card under a Deck with legacy isPublic

カテゴリ: `read`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Card belongs to uid and its parent Deck keeps legacy isPublic: true.

When:

- Read the Card document through the Rules-enabled SDK.

Then:

- Rules deny this Card read request.

<a id="firestore-rules-card-17"></a>

### FIRESTORE-RULES-CARD-17 Deny Card creation by an unauthenticated visitor

カテゴリ: `write`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. The proposed Card document claims owner uid and the parent Deck belongs to uid.

When:

- Create the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card create request.

When:

- The non-anonymous owner sends the same create request.

Then:

- Rules accept it, so only the requester caused the rejection.

<a id="firestore-rules-card-18"></a>

### FIRESTORE-RULES-CARD-18 Deny Card updates by an unauthenticated visitor

カテゴリ: `write`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Card belongs to uid. Its parent Deck also belongs to uid, and FSRS and deletedAt are null.

When:

- Update the Card document with frontText set to Updated.

Then:

- Rules reject this Card update request.

When:

- The non-anonymous owner sends the same update request.

Then:

- Rules accept it, so only the requester caused the rejection.

<a id="firestore-rules-card-19"></a>

### FIRESTORE-RULES-CARD-19 Deny Card physical deletion by an unauthenticated visitor

カテゴリ: `write`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Card belongs to uid.

When:

- Physically delete the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card physically delete request.

<a id="firestore-rules-card-20"></a>

### FIRESTORE-RULES-CARD-20 Reject obsolete personal study fields on creation and update

カテゴリ: `write`

区分: 異常系

Given:

- Seed the owner's public Deck and active Card with null FSRS.
- The owner has an active Card and parent Deck. Rows supply difficulty, numberOfSeen, firstSeenAt, lastSeenAt, nextSeeingAt, interval, or studySchedule.

When:

- Create a new Card containing the row's obsolete field.

Then:

- Rules reject the unsupported field on creation.

When:

- Add the same obsolete field to the saved Card.

Then:

- Rules reject the unsupported field on update.

<a id="firestore-rules-card-21"></a>

### FIRESTORE-RULES-CARD-21 Allow owner FSRS writes while protecting Card identity

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Seed the owner's public Deck and active Card with null FSRS.
- The non-anonymous owner has an active Card with null FSRS in an owned public Deck.

When:

- Read the Card by ID.

Then:

- Rules allow the owner document read.

When:

- Query Cards restricted to owner UID.

Then:

- Rules allow the owner-scoped query.

When:

- Update the Card with the valid FSRS map.

Then:

- Rules accept the owner FSRS update.

When:

- Change the Card owner UID.

Then:

- Rules reject owner UID changes.

When:

- Change its parent Deck ID.

Then:

- Rules reject parent Deck changes.

When:

- Change its original createdAt timestamp.

Then:

- Rules reject creation-time changes.

When:

- Physically delete the Card.

Then:

- Rules reject physical deletion.

<a id="firestore-rules-card-22"></a>

### FIRESTORE-RULES-CARD-22 Limit FSRS reads to the owner UID under a Deck with legacy isPublic and deny foreign and guest Card writes

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Seed the owner's public Deck and active Card with null FSRS.
- An owned Deck with legacy isPublic contains an active Card with valid FSRS. Rows use another account, an anonymous account with owner UID, or no authentication.

When:

- Read the Card and keep either its FSRS or the rejection code.

Then:

- Only the owner UID reads the saved FSRS.

When:

- Overwrite the Card with the base document.

Then:

- Rules reject replacement by this requester.

When:

- Reset its FSRS to null.

Then:

- Rules reject the requester's FSRS update.

When:

- Physically delete the public Card.

Then:

- Rules reject the requester's physical deletion.

<a id="firestore-rules-card-23"></a>

### FIRESTORE-RULES-CARD-23 Validate FSRS map shape and ownership without numeric validation

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Seed the owner's public Deck and active Card with null FSRS.
- The non-anonymous owner has an active Card with null FSRS in their public Deck.

When:

- Set FSRS to scalar number 1.

Then:

- Rules reject scalar FSRS because only null or a map is allowed.

When:

- Set FSRS to an empty map.

Then:

- Rules accept the empty map without requiring application FSRS fields.

When:

- Set FSRS to a map with difficulty 0 and infinite stability.

Then:

- Rules accept the map values. Detailed numeric validation belongs to application parsing.

Given:

- Replace the stored Card with another owner's Card.

When:

- Update the other owner's Card with valid FSRS.

Then:

- Rules reject updating another owner's Card.

Given:

- Restore Card ownership but set deletedAt to 1000.

When:

- Update the logically deleted owned Card with valid FSRS.

Then:

- Rules reject changing FSRS on the deleted Card.

Given:

- Restore the active Card but change its parent Deck's owner.

When:

- Update the Card with valid FSRS under another owner's Deck.

Then:

- Rules reject the write under another owner's parent Deck.

<a id="firestore-rules-card-24"></a>

### FIRESTORE-RULES-CARD-24 Prevent FSRS updates from recreating a physically deleted Card

カテゴリ: `write`

区分: 異常系

Given:

- Seed the owner's public Deck and active Card with null FSRS.
- The owner's Card is physically removed using Rules-disabled setup. Its parent Deck remains.

When:

- Update FSRS using the removed Card's document reference.

Then:

- The update fails and does not recreate the missing Card.

<a id="firestore-rules-card-25"></a>

### FIRESTORE-RULES-CARD-25 Allow owner tombstoning and edits that preserve Card deletion

カテゴリ: `write`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The non-anonymous owner has an active Card in an owned parent Deck.

When:

- Set the Card deletion time to 1000.

Then:

- Rules accept the owner tombstone.

When:

- Edit the logically deleted Card frontText to Updated without clearing deletedAt.

Then:

- Rules accept the edit. The saved Card retains deletedAt 1000 and the Updated content.

<a id="firestore-rules-card-26"></a>

### FIRESTORE-RULES-CARD-26 Deny clearing or omitting an existing Card tombstone

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The non-anonymous owner has a saved Card with deletedAt 1000. Rows attempt null, field removal, or replacement without deletedAt.

When:

- Attempt the row's deletion-field reset, removal, or full document replacement.

Then:

- Rules reject restoration and every saved Card value remains unchanged.

<a id="firestore-rules-card-27"></a>

### FIRESTORE-RULES-CARD-27 Requires server update times for card writes

カテゴリ: `write`

区分: 異常系

Given:

- Two independent clients have access to the same account.
- An owner write requires a trusted update time.

When:

- Attempt the timestamp variants through the shared write helper.

Then:

- The authorized write has a saved Timestamp.

<a id="firestore-rules-card-28"></a>

### FIRESTORE-RULES-CARD-28 Deny Card creation by the non-anonymous owner without an owned parent Deck

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner and the proposed Card claims owner uid. Rows use a parent Deck that does not exist or belongs to other.

When:

- Create the Card document through the Rules-enabled SDK.

Then:

- Rules reject this Card create request.

Given:

- The parent Deck now belongs to uid.

When:

- Send the same create request again.

Then:

- Rules accept it, so only the parent Deck caused the rejection.

<a id="firestore-rules-card-29"></a>

### FIRESTORE-RULES-CARD-29 Deny Card updates by the non-anonymous owner when the parent Deck is missing

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. An existing Card belongs to uid, but its parent Deck does not exist. Its FSRS and deletedAt are null.

When:

- Update the Card document with frontText set to Updated.

Then:

- Rules reject this Card update request.

Given:

- The parent Deck now exists and belongs to uid.

When:

- Send the same update request again.

Then:

- Rules accept it, so only the missing parent Deck caused the rejection.

<a id="firestore-rules-card-30"></a>

### FIRESTORE-RULES-CARD-30 Validate Card field types and the embedded id

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The non-anonymous owner uid has a Deck and prepares a Card as the app writes it, with its document id.

When:

- Create the Card with an embedded id equal to its document id.

Then:

- Rules accept the create.

When:

- Create or update Cards with a wrong-typed field, a missing backText, or another id.

Then:

- Rules reject every write.
