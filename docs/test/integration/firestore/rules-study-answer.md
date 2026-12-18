# StudyAnswer Firestore Rules 結合テスト仕様書

## 目的

実際の `firestore.rules` に対する StudyAnswer entity の許可・拒否を、認証主体と SDK 操作の組み合わせで確認する。

共通前提は [AGENTS.md](./AGENTS.md#security-rules-common-prerequisites) を参照する。

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-RULES-STUDY-ANSWER-01 | batch | 正常系 | [回答作成と Card.fsrs・session 更新を同じ batch で許可する](#firestore-rules-study-answer-01) |
| FIRESTORE-RULES-STUDY-ANSWER-02 | write | 正常系 | [回答 ID と完了後の回答順序はアプリケーションの責務とする](#firestore-rules-study-answer-02) |
| FIRESTORE-RULES-STUDY-ANSWER-03 | write | 異常系 | [保存済みの回答履歴は本人でも更新・削除できない](#firestore-rules-study-answer-03) |
| FIRESTORE-RULES-STUDY-ANSWER-04 | batch | 異常系 | [他ユーザーと同一 UID の匿名認証による回答の読取・batch を拒否する](#firestore-rules-study-answer-04) |
| FIRESTORE-RULES-STUDY-ANSWER-05 | write | 異常系 | [StudyAnswer の書き込みにサーバー時刻を要求する](#firestore-rules-study-answer-05) |
| FIRESTORE-RULES-STUDY-ANSWER-06 | write | 異常系 | [不正な形の回答の作成を拒否する](#firestore-rules-study-answer-06) |

<a id="firestore-rules-study-answer-01"></a>

### FIRESTORE-RULES-STUDY-ANSWER-01 回答作成と Card.fsrs・session 更新を同じ batch で許可する

カテゴリ: `batch`

区分: 正常系

Given:

- 非匿名認証の UID `owner` が、Deck `deck`、Card `first` / `last`、未終了の session `session` を所有する。
- 回答は同じ UID・Deck・session・Card を参照し、`{ type: "rating", rating: "good" }` と Timestamp の回答日時を持つ。

When:

- 最初と最後の Card について、回答作成・Card.fsrs 更新・session の位置更新を1つの SDK batch に入れて commit する。最後の batch には completed と endedAt も含める。
- 各回答を本人として get する。

Then:

- 両方の batch commit と回答の読取が許可される。

Rules が常に batch を必須にする契約ではない。単独の回答作成は次のケースで確認する。

<a id="firestore-rules-study-answer-02"></a>

### FIRESTORE-RULES-STUDY-ANSWER-02 回答 ID と完了後の回答順序はアプリケーションの責務とする

カテゴリ: `write`

区分: 正常系

Given:

- 本人が同じ Deck に属する Card と session を所有している。

When:

- 最後の Card に対する回答を単独で作成する。session を completed に更新した後、同じ Card に別の回答 ID でもう一度回答を作成する。

Then:

- 単独作成と、session 完了後の別 ID での作成がどちらも許可される。

一意な回答 ID、回答順序、Card 進捗更新の同時実行を Rules の保証として扱わない。

<a id="firestore-rules-study-answer-03"></a>

### FIRESTORE-RULES-STUDY-ANSWER-03 保存済みの回答履歴は本人でも更新・削除できない

カテゴリ: `write`

区分: 異常系

Given:

- 本人の rating `good` の回答履歴が存在する。

When:

- rating を `again` にする update と、回答の delete を実行する。

Then:

- 更新と削除はどちらも拒否される。

<a id="firestore-rules-study-answer-04"></a>

### FIRESTORE-RULES-STUDY-ANSWER-04 他ユーザーと同一 UID の匿名認証による回答の読取・batch を拒否する

カテゴリ: `batch`

区分: 異常系

Given:

- UID `owner` の回答履歴、Card、session が存在する。
- 主体は他ユーザーと、所有者と同じ UID の匿名認証の2通りとする。

When:

- 回答を get する。続いて回答作成・Card.fsrs への書き込み・session 更新を含む batch を commit する。Card の fsrs と updatedAt を更新する。

Then:

- 両方の主体で、回答の読取と batch commit が拒否される。

<a id="firestore-rules-study-answer-05"></a>

### FIRESTORE-RULES-STUDY-ANSWER-05 StudyAnswer の書き込みにサーバー時刻を要求する

カテゴリ: `write`

区分: 異常系

Given:

- 本人の StudyAnswer と必要な参照先を用意し、有効な保存内容がある。

When:

- SDK から updatedAt を数値、端末生成 Timestamp、または省略した値で保存する。続いて serverTimestamp を指定する。

Then:

- 前者を Rules が拒否し、serverTimestamp の書き込みだけを許可する。回答の更新と削除は別の認可仕様に従う。

<a id="firestore-rules-study-answer-06"></a>

### FIRESTORE-RULES-STUDY-ANSWER-06 不正な形の回答の作成を拒否する

カテゴリ: `write`

区分: 異常系

Given:

- 非匿名認証の UID `owner` が回答を作成できる。
- 有効な回答は uid・sessionId・deckId・cardId・answer・answeredAt・createdAt・updatedAt を持ち、answer は `{ type: "rating", rating }` で rating は again / hard / good / easy のいずれかである。

When:

- 次の回答を個別に新規作成する。uid と updatedAt と未知の field だけの回答、未知の field を加えた回答、rating が `perfect` の回答、answer の type が `text` の回答、answeredAt が文字列の回答、cardId が空文字の回答。
- 対照として有効な回答を新規作成する。

Then:

- 不正な回答の作成はすべて拒否され、有効な回答の作成だけが許可される。
