# Rules Deck Firestore Integration テスト仕様書

## 目的

Check deck ownership, authorized queries, server timestamps and deletion restrictions. [AGENTS](./AGENTS.md#security-rules-common-prerequisites)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-RULES-DECK-01 | read | 異常系 | [Deny foreign and guest reads of Decks that keep legacy isPublic](#firestore-rules-deck-01) |
| FIRESTORE-RULES-DECK-02 | read | 正常系 | [Allow Deck reads by the non-anonymous owner](#firestore-rules-deck-02) |
| FIRESTORE-RULES-DECK-03 | write | 正常系 | [Allow Deck creation by the non-anonymous owner](#firestore-rules-deck-03) |
| FIRESTORE-RULES-DECK-04 | write | 正常系 | [Allow Deck updates by the non-anonymous owner](#firestore-rules-deck-04) |
| FIRESTORE-RULES-DECK-05 | write | 異常系 | [Deny Deck physical deletion by the non-anonymous owner](#firestore-rules-deck-05) |
| FIRESTORE-RULES-DECK-06 | read | 異常系 | [Deny Deck reads by a different authenticated user](#firestore-rules-deck-06) |
| FIRESTORE-RULES-DECK-07 | read | 異常系 | [Deny a different authenticated user reads of a Deck with legacy isPublic](#firestore-rules-deck-07) |
| FIRESTORE-RULES-DECK-08 | write | 異常系 | [Deny Deck creation by a different authenticated user](#firestore-rules-deck-08) |
| FIRESTORE-RULES-DECK-09 | write | 異常系 | [Deny Deck updates by a different authenticated user](#firestore-rules-deck-09) |
| FIRESTORE-RULES-DECK-10 | write | 異常系 | [Deny Deck physical deletion by a different authenticated user](#firestore-rules-deck-10) |
| FIRESTORE-RULES-DECK-11 | write | 異常系 | [Deny Deck creation by an anonymous account with the owner UID](#firestore-rules-deck-11) |
| FIRESTORE-RULES-DECK-12 | write | 異常系 | [Deny Deck updates by an anonymous account with the owner UID](#firestore-rules-deck-12) |
| FIRESTORE-RULES-DECK-13 | write | 異常系 | [Deny Deck physical deletion by an anonymous account with the owner UID](#firestore-rules-deck-13) |
| FIRESTORE-RULES-DECK-14 | read | 正常系 / 異常系 | [Allow an anonymous user to read only Decks with the same UID](#firestore-rules-deck-14) |
| FIRESTORE-RULES-DECK-15 | read | 異常系 | [Deny Deck reads by an unauthenticated visitor](#firestore-rules-deck-15) |
| FIRESTORE-RULES-DECK-16 | read | 異常系 | [Deny unauthenticated reads of a Deck with legacy isPublic](#firestore-rules-deck-16) |
| FIRESTORE-RULES-DECK-17 | write | 異常系 | [Deny Deck creation by an unauthenticated visitor](#firestore-rules-deck-17) |
| FIRESTORE-RULES-DECK-18 | write | 異常系 | [Deny Deck updates by an unauthenticated visitor](#firestore-rules-deck-18) |
| FIRESTORE-RULES-DECK-19 | write | 異常系 | [Deny Deck physical deletion by an unauthenticated visitor](#firestore-rules-deck-19) |
| FIRESTORE-RULES-DECK-20 | write | 異常系 | [Deny owner UID changes, null, removal, and omission](#firestore-rules-deck-20) |
| FIRESTORE-RULES-DECK-21 | write | 異常系 | [Deny taking another account's Deck through update or replacement](#firestore-rules-deck-21) |
| FIRESTORE-RULES-DECK-22 | read | 正常系 | [List active and deleted owned Decks without foreign Decks](#firestore-rules-deck-22) |
| FIRESTORE-RULES-DECK-23 | read | 異常系 | [Deny unrestricted and foreign-owner Deck queries](#firestore-rules-deck-23) |
| FIRESTORE-RULES-DECK-24 | read | 異常系 | [Deny anonymous reads of another owner's private Deck](#firestore-rules-deck-24) |
| FIRESTORE-RULES-DECK-25 | write | 正常系 | [Allow owner tombstoning and edits that preserve Deck deletion](#firestore-rules-deck-25) |
| FIRESTORE-RULES-DECK-26 | write | 異常系 | [Deny clearing or omitting an existing Deck tombstone](#firestore-rules-deck-26) |
| FIRESTORE-RULES-DECK-27 | write | 異常系 | [Requires server update times for deck writes](#firestore-rules-deck-27) |
| FIRESTORE-RULES-DECK-28 | write | 正常系 / 異常系 | [Deny Deck creation as public and accept queued creates with isPublic false](#firestore-rules-deck-28) |
| FIRESTORE-RULES-DECK-29 | write | 正常系 / 異常系 | [Allow only updates that keep or remove legacy isPublic](#firestore-rules-deck-29) |
| FIRESTORE-RULES-DECK-30 | write | 正常系 / 異常系 | [Validate Deck keys, field types, and the embedded id](#firestore-rules-deck-30) |

<a id="firestore-rules-deck-01"></a>

### FIRESTORE-RULES-DECK-01 Deny foreign and guest reads of Decks that keep legacy isPublic

カテゴリ: `read`

区分: 異常系

Given:

- Another owner has a deleted Deck and an active Deck that both keep legacy isPublic: true. Rows use a different account, an anonymous account, or no authentication.

When:

- Read the Deck with deletedAt 1000.

Then:

- Rules deny access to the deleted Deck in every requester row.

When:

- Read the active Deck with legacy isPublic as the same requester.

Then:

- Rules deny access because legacy isPublic grants no read permission.

<a id="firestore-rules-deck-02"></a>

### FIRESTORE-RULES-DECK-02 Allow Deck reads by the non-anonymous owner

カテゴリ: `read`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. An existing Deck belongs to uid. Independent rows use active and logically deleted states.

When:

- Read the Deck document through the Rules-enabled SDK.

Then:

- Rules authorize this Deck read request.

<a id="firestore-rules-deck-03"></a>

### FIRESTORE-RULES-DECK-03 Allow Deck creation by the non-anonymous owner

カテゴリ: `write`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. The proposed Deck document claims owner uid.

When:

- Create the Deck document through the Rules-enabled SDK.

Then:

- Rules authorize this Deck create request.

<a id="firestore-rules-deck-04"></a>

### FIRESTORE-RULES-DECK-04 Allow Deck updates by the non-anonymous owner

カテゴリ: `write`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. An existing Deck belongs to uid.

When:

- Update the Deck document with the supplied name change.

Then:

- Rules authorize this Deck update request.

<a id="firestore-rules-deck-05"></a>

### FIRESTORE-RULES-DECK-05 Deny Deck physical deletion by the non-anonymous owner

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner. An existing Deck belongs to uid.

When:

- Physically delete the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck physically delete request.

<a id="firestore-rules-deck-06"></a>

### FIRESTORE-RULES-DECK-06 Deny Deck reads by a different authenticated user

カテゴリ: `read`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Deck belongs to uid. Independent rows omit isPublic or set it false.

When:

- Read the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck read request in every visibility row.

<a id="firestore-rules-deck-07"></a>

### FIRESTORE-RULES-DECK-07 Deny a different authenticated user reads of a Deck with legacy isPublic

カテゴリ: `read`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Deck belongs to uid and keeps legacy isPublic: true.

When:

- Read the Deck document through the Rules-enabled SDK.

Then:

- Rules deny this Deck read request.

<a id="firestore-rules-deck-08"></a>

### FIRESTORE-RULES-DECK-08 Deny Deck creation by a different authenticated user

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. The proposed Deck document claims owner uid.

When:

- Create the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck create request.

<a id="firestore-rules-deck-09"></a>

### FIRESTORE-RULES-DECK-09 Deny Deck updates by a different authenticated user

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.

When:

- Update the Deck document with the supplied name change.

Then:

- Rules reject this Deck update request in every visibility row.

<a id="firestore-rules-deck-10"></a>

### FIRESTORE-RULES-DECK-10 Deny Deck physical deletion by a different authenticated user

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The requester is a different authenticated user. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.

When:

- Physically delete the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck physically delete request in every visibility row.

<a id="firestore-rules-deck-11"></a>

### FIRESTORE-RULES-DECK-11 Deny Deck creation by an anonymous account with the owner UID

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous account with the owner UID. The proposed Deck document claims owner uid.

When:

- Create the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck create request.

<a id="firestore-rules-deck-12"></a>

### FIRESTORE-RULES-DECK-12 Deny Deck updates by an anonymous account with the owner UID

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous account with the owner UID. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.

When:

- Update the Deck document with the supplied name change.

Then:

- Rules reject this Deck update request in every visibility row.

<a id="firestore-rules-deck-13"></a>

### FIRESTORE-RULES-DECK-13 Deny Deck physical deletion by an anonymous account with the owner UID

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous account with the owner UID. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.

When:

- Physically delete the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck physically delete request in every visibility row.

<a id="firestore-rules-deck-14"></a>

### FIRESTORE-RULES-DECK-14 Allow an anonymous user to read only Decks with the same UID

カテゴリ: `read`

区分: 正常系 / 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- The requester is an anonymous user uid. An active Deck belongs to uid, and another-user's Deck keeps legacy isPublic: true.

When:

- Read the Deck with the same UID.

Then:

- Rules authorize it because reads match the owner UID, not the sign-in provider.

When:

- Read another-user's Deck with legacy isPublic.

Then:

- Rules deny the read.

<a id="firestore-rules-deck-15"></a>

### FIRESTORE-RULES-DECK-15 Deny Deck reads by an unauthenticated visitor

カテゴリ: `read`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Deck belongs to uid. Independent rows omit isPublic or set it false.

When:

- Read the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck read request in every visibility row.

<a id="firestore-rules-deck-16"></a>

### FIRESTORE-RULES-DECK-16 Deny unauthenticated reads of a Deck with legacy isPublic

カテゴリ: `read`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Deck belongs to uid and keeps legacy isPublic: true.

When:

- Read the Deck document through the Rules-enabled SDK.

Then:

- Rules deny this Deck read request.

<a id="firestore-rules-deck-17"></a>

### FIRESTORE-RULES-DECK-17 Deny Deck creation by an unauthenticated visitor

カテゴリ: `write`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. The proposed Deck document claims owner uid.

When:

- Create the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck create request.

<a id="firestore-rules-deck-18"></a>

### FIRESTORE-RULES-DECK-18 Deny Deck updates by an unauthenticated visitor

カテゴリ: `write`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.

When:

- Update the Deck document with the supplied name change.

Then:

- Rules reject this Deck update request in every visibility row.

<a id="firestore-rules-deck-19"></a>

### FIRESTORE-RULES-DECK-19 Deny Deck physical deletion by an unauthenticated visitor

カテゴリ: `write`

区分: 異常系

Given:

- Use a Rules-enabled client without authentication credentials.
- The requester is an unauthenticated visitor. An existing Deck belongs to uid. Independent rows omit isPublic or set it false or true. DeletedAt is null.

When:

- Physically delete the Deck document through the Rules-enabled SDK.

Then:

- Rules reject this Deck physically delete request in every visibility row.

<a id="firestore-rules-deck-20"></a>

### FIRESTORE-RULES-DECK-20 Deny owner UID changes, null, removal, and omission

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The non-anonymous requester uid owns the saved Deck.

When:

- Change uid to another-user.

Then:

- Rules reject ownership transfer.

When:

- Set uid to null.

Then:

- Rules reject a null owner UID.

When:

- Remove the uid field.

Then:

- Rules reject removing the owner UID.

When:

- Replace the document without uid.

Then:

- Rules reject replacement that omits ownership.

<a id="firestore-rules-deck-21"></a>

### FIRESTORE-RULES-DECK-21 Deny taking another account's Deck through update or replacement

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as non-owner invalid through google.com.
- The authenticated requester invalid accesses a Deck owned by uid. Rows cover private and public visibility.

When:

- Update the foreign Deck to claim requester UID invalid.

Then:

- Rules reject the ownership takeover through update.

When:

- Replace the foreign Deck with a document claiming requester ownership.

Then:

- Rules reject the ownership takeover through replacement.

<a id="firestore-rules-deck-22"></a>

### FIRESTORE-RULES-DECK-22 List active and deleted owned Decks without foreign Decks

カテゴリ: `read`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester owns active private and public Decks and a deleted public Deck. Another user owns separate active private and public Decks.

When:

- Query Decks with uid equal to the authenticated requester.

Then:

- The exact result IDs are deleted, private, and public, excluding both other-owner Decks.

<a id="firestore-rules-deck-23"></a>

### FIRESTORE-RULES-DECK-23 Deny unrestricted and foreign-owner Deck queries

カテゴリ: `read`

区分: 異常系

Given:

- Owner uid has active private and public Decks. Rows use another account, an anonymous account, or no authentication.

When:

- Query the Deck collection without ownership or public constraints.

Then:

- Rules reject the unrestricted collection query.

When:

- Query Decks restricted to the different owner uid.

Then:

- Rules reject the foreign-owner query because its scope can include private Decks.

<a id="firestore-rules-deck-24"></a>

### FIRESTORE-RULES-DECK-24 Deny anonymous reads of another owner's private Deck

カテゴリ: `read`

区分: 異常系

Given:

- Authenticate the Rules-enabled client anonymously with UID uid.
- An anonymous account with uid accesses a Deck owned by another-user. Rows omit isPublic or set it false.

When:

- Read the foreign private Deck.

Then:

- Rules deny the read for both visibility rows.

<a id="firestore-rules-deck-25"></a>

### FIRESTORE-RULES-DECK-25 Allow owner tombstoning and edits that preserve Deck deletion

カテゴリ: `write`

区分: 正常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The non-anonymous owner has an active Deck.

When:

- Set the Deck deletion time to 1000.

Then:

- Rules accept the owner tombstone.

When:

- Edit the logically deleted Deck name to Updated without clearing deletedAt.

Then:

- Rules accept the edit. The saved Deck retains deletedAt 1000 and the Updated content.

<a id="firestore-rules-deck-26"></a>

### FIRESTORE-RULES-DECK-26 Deny clearing or omitting an existing Deck tombstone

カテゴリ: `write`

区分: 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The non-anonymous owner has a saved Deck with deletedAt 1000. Rows attempt null, field removal, or replacement without deletedAt.

When:

- Attempt the row's deletion-field reset, removal, or full document replacement.

Then:

- Rules reject restoration and every saved Deck value remains unchanged.

<a id="firestore-rules-deck-27"></a>

### FIRESTORE-RULES-DECK-27 Requires server update times for deck writes

カテゴリ: `write`

区分: 異常系

Given:

- Two independent clients have access to the same account.
- An owner write requires a trusted update time.

When:

- Attempt the timestamp variants through the shared write helper.

Then:

- The authorized write has a saved Timestamp.

<a id="firestore-rules-deck-28"></a>

### FIRESTORE-RULES-DECK-28 Deny Deck creation as public and accept queued creates with isPublic false

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The requester is the non-anonymous owner uid.

When:

- Create an owned Deck that includes isPublic: true.

Then:

- Rules reject the create.

When:

- Create an owned Deck that includes isPublic: false, as the app queues it before sign-in.

Then:

- Rules allow the create so that the queued Deck is not lost.

<a id="firestore-rules-deck-29"></a>

### FIRESTORE-RULES-DECK-29 Allow only updates that keep or remove legacy isPublic

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The owner has an active Deck stored without isPublic, with isPublic: false, or with isPublic: true.

When:

- Add isPublic, change its value, rename the Deck, or delete isPublic.

Then:

- Rules reject adding or changing isPublic and allow the rename and the deletion.

<a id="firestore-rules-deck-30"></a>

### FIRESTORE-RULES-DECK-30 Validate Deck keys, field types, and the embedded id

カテゴリ: `write`

区分: 正常系 / 異常系

Given:

- Authenticate the Rules-enabled client as owner uid through google.com.
- The non-anonymous owner uid prepares a Deck as the app writes it, with its document id and both filters.

When:

- Create the Deck with an embedded id equal to its document id.

Then:

- Rules accept the create.

When:

- Create Decks with an unknown key, a wrong-typed field, a missing name, another id, or a malformed filter.

Then:

- Rules reject every create.

When:

- Create the same Deck again with a later createdAt, as an import or sample Deck retry does.

Then:

- Rules accept the retry, which replaces the saved Deck.

When:

- Add an unknown key, change a type or the embedded id, or save a malformed filter.

Then:

- Rules reject every update.

Given:

- The owner also has a saved Deck that still carries a retired url field.

When:

- Rename the legacy Deck, then tombstone it.

Then:

- Rules accept both writes because they leave the retired field unchanged.
