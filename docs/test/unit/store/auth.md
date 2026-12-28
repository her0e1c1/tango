# Auth Store Unit テスト仕様書

## 目的

Check which identity and authentication state are available before and after a change. [ACCOUNT-03](../../e2e/account.md#account-03) [ACCOUNT-04](../../e2e/account.md#account-04) [AGENTS](./AGENTS.md)

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-STORE-AUTH-01 | initial | 正常系 | [Starts a fresh runtime without an identity](#unit-store-auth-01) |
| UNIT-STORE-AUTH-02 | state-change | 正常系 / 異常系 | [Replaces a previous session with the current identity](#unit-store-auth-02) |
| UNIT-STORE-AUTH-03 | state-change | 正常系 / 異常系 | [Clears identity when authentication becomes unavailable](#unit-store-auth-03) |

<a id="unit-store-auth-01"></a>

### UNIT-STORE-AUTH-01 Starts a fresh runtime without an identity

カテゴリ: `initial`

区分: 正常系

Given:

- A newly loaded authentication model has received no authentication result.

When:

- Read the initial session and persistence identity.

Then:

- Initialization exposes no identity or authenticated-user metadata.

<a id="unit-store-auth-02"></a>

### UNIT-STORE-AUTH-02 Replaces a previous session with the current identity

カテゴリ: `state-change`

区分: 正常系 / 異常系

Given:

- The previous session contains another identity, a pending attempt, or an authentication failure.

| Before | Identity received |
| --- | --- |
| Signed-in user A with a name | Anonymous B without a name |
| Anonymous sign-in pending | Linked user A, Alice |
| Sign-in failed | Linked user A, Alice |

When:

- Publish the newly authenticated user's identity.

Then:

- Only the current identity remains, with no previous failure details.

<a id="unit-store-auth-03"></a>

### UNIT-STORE-AUTH-03 Clears identity when authentication becomes unavailable

カテゴリ: `state-change`

区分: 正常系 / 異常系

Given:

- Authentication has the previous identity or an unfinished attempt.

| Before | New state | Allowed details |
| --- | --- | --- |
| Authenticated A | Initializing | None |
| Authenticated A | Authenticating | None |
| Authenticating | Failure | Current failure only |

When:

- Publish the current unfinished or failed authentication state.

Then:

- Only that state and its own failure information remain available.
