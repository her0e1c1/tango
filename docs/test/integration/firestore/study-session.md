# StudySession Firestore 結合テスト仕様書

## 目的

途中の学習を同じ順序・位置から再開できること、明示的な再開始・中断・完了で再開対象が正しく切り替わることを確認する。
オフラインで受け付けた操作や保存済みデータの変更についても、保存結果と購読後の再開対象が一致することを保証する。
関数の呼び出し順や内部の store 構造ではなく、保存された session と公開 query から取得できる再開対象を観測する。

関連仕様: [PLAYWRIGHT-STUDY-SESSION-START-04](../playwright/study-session-start.md#playwright-study-session-start-04)、[STUDY-SESSION-03](../../e2e/study-session.md#study-session-03)、[STUDY-SESSION-05](../../e2e/study-session.md#study-session-05)、[PERSISTENCE-02](../../e2e/persistence.md#persistence-02)

共通の実行・検証前提は [AGENTS.md](./AGENTS.md#共通前提) を参照する。

## 学習対象と用語

特記しない限り、学習対象は `first`、`second`、`third` の3枚で、順序は固定、枚数制限はない。位置 `0`・`1`・`2` は、それぞれ1枚目・2枚目・3枚目を表す。
進行・完了は評価を伴わない本番の学習保存操作で確認し、本人の Deck と Card をアプリケーションでも参照できる状態にする。
「再開対象」は Deck ごとに公開 query `getStudySession` で取得できる未終了の session を指す。

認可・物理削除の拒否は [Rules / StudySession](./rules-study-session.md)、回答・FSRS との一括保存は [StudyAnswer](./study-answer.md) で扱う。

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| FIRESTORE-STUDY-SESSION-01 | batch | 正常系 | [途中の学習を保存した順序と位置から再開できる](#firestore-study-session-01) |
| FIRESTORE-STUDY-SESSION-02 | batch | 正常系 | [離脱だけでは終了せず最初からやり直すと旧セッションを中断する](#firestore-study-session-02) |
| FIRESTORE-STUDY-SESSION-03 | write | 正常系 | [最後のカードを完了した操作が重複しても終了記録を変更しない](#firestore-study-session-03) |
| FIRESTORE-STUDY-SESSION-04 | batch | 正常系 | [オフラインで中断した学習を重複なく同期できる](#firestore-study-session-04) |
| FIRESTORE-STUDY-SESSION-05 | batch | 正常系 | [別Deckの未送信書込とともにやり直しを再接続後に完了する](#firestore-study-session-05) |
| FIRESTORE-STUDY-SESSION-06 | read | 異常系 | [不正な保存データが混在しても有効な学習を復元してやり直せる](#firestore-study-session-06) |
| FIRESTORE-STUDY-SESSION-07 | write | 正常系 | [次のカードへ進めた操作が重複してもカードを飛ばさない](#firestore-study-session-07) |
| FIRESTORE-STUDY-SESSION-08 | write | 正常系 | [学習を再開した時刻だけを更新し順序と位置を維持する](#firestore-study-session-08) |
| FIRESTORE-STUDY-SESSION-09 | read | 正常系 | [古い学習の更新時刻に惑わされずDeckごとに最新のセッションを復元する](#firestore-study-session-09) |
| FIRESTORE-STUDY-SESSION-10 | read | 正常系 | [最新の学習が終了済みなら古い未終了セッションも復元しない](#firestore-study-session-10) |
| FIRESTORE-STUDY-SESSION-11 | read | 正常系 | [購読をやり直さず保存された進行位置を反映する](#firestore-study-session-11) |
| FIRESTORE-STUDY-SESSION-12 | read | 正常系 | [保存された終了を反映し別Deckの学習は維持する](#firestore-study-session-12) |
| FIRESTORE-STUDY-SESSION-13 | batch | 正常系 | [オフラインで完了した学習を重複なく同期し再開対象に戻さない](#firestore-study-session-13) |
| FIRESTORE-STUDY-SESSION-14 | write | 正常系 | [学習対象が0枚ならセッションを作成せず既存の学習も中断しない](#firestore-study-session-14) |
| FIRESTORE-STUDY-SESSION-15 | write | 異常系 | [不正なカード順序をPromise の reject で拒否し保存済みの学習を維持する](#firestore-study-session-15) |
| FIRESTORE-STUDY-SESSION-16 | write | 異常系 | [所有者が変わった後の書込をPromise の reject で拒否する](#firestore-study-session-16) |
| FIRESTORE-STUDY-SESSION-17 | read | 正常系 | [同期時刻と学習日時を分離して履歴と再開状態を共有する](#firestore-study-session-17) |
| FIRESTORE-STUDY-SESSION-18 | write | 異常系 | [不正な位置変更で保存済みの学習を変更しない](#firestore-study-session-18) |

<a id="firestore-study-session-01"></a>

### FIRESTORE-STUDY-SESSION-01 途中の学習を保存した順序と位置から再開できる

カテゴリ: `batch`

区分: 正常系

Given:

- 本人の新しい Deck に3枚の学習対象があり、まだ学習を開始していない。

When:

- 学習を開始して2枚目まで進め、保存完了後に再購読する。

Then:

- 保存先は開始時と同じ session ID で、本人の UID・Deck ID・順序 `first`、`second`、`third`・位置 `1` を保持する。
- 開始日時は開始時の値を保持し、開始日時・作成日時・更新日時は Timestamp で保存される。終了日時・終了理由は `null` で、回答配列は保存しない。
- 再開対象として同じ session ID・順序・位置 `1` を取得でき、最終学習時刻は正数である。
- 購読エラーは通知されない。

<a id="firestore-study-session-02"></a>

### FIRESTORE-STUDY-SESSION-02 離脱だけでは終了せず最初からやり直すと旧セッションを中断する

カテゴリ: `batch`

区分: 正常系

Given:

- 本人の学習が2枚目まで進んでおり、位置 `1` を保存している。

When:

- 学習の購読を解除する。その後、購読を戻して同じ Deck の学習を最初からやり直す。

Then:

| 観測時点 | 旧セッション | 新セッション |
| --- | --- | --- |
| 購読を解除した直後 | 位置 `1`、終了日時・終了理由は `null` | まだ作成されない |
| 最初からやり直した後 | 位置 `1` を保持し、終了理由 `abandoned` と終了日時を保存する | 旧セッションと異なる ID、指定した3枚の順序、位置 `0`、終了日時・終了理由 `null` で保存する |

<a id="firestore-study-session-03"></a>

### FIRESTORE-STUDY-SESSION-03 最後のカードを完了した操作が重複しても終了記録を変更しない

カテゴリ: `write`

区分: 正常系

Given:

- 本人の学習が最後のカード、位置 `2` に到達している。

When:

- 最後のカードの完了を保存し、その保存後に同じ完了操作をもう一度処理する。

Then:

- 最初の保存操作は保存成功後に完了したセッションと終了理由 `completed` を返し、重複した操作はセッション不一致のエラーで reject する。購読反映は別途待つ。
- 位置 `2`、終了理由 `completed`、Timestamp の終了日時が保存され、再開対象から外れる。
- 開始日時と作成日時は開始時の値を保持する。
- 重複操作後の保存内容は最初の完了保存後と同一で、終了日時・更新日時も書き換わらない。

<a id="firestore-study-session-04"></a>

### FIRESTORE-STUDY-SESSION-04 オフラインで中断した学習を重複なく同期できる

カテゴリ: `batch`

区分: 正常系

Given:

- 本人の学習を開始・保存・購読済みであり、ネットワークが無効である。

When:

- 2枚目への位置変更を要求し、cache 反映と未完了を確認して再接続する。保存完了後に再びオフラインにして明示的に中断する。
- 購読を解除してメモリ上の学習状態を破棄し、再接続して未送信書込の完了を待つ。

Then:

- 位置変更と中断の Promise はオフライン中に完了せず、それぞれ再接続後に `true` と `undefined` に resolve する。
- 再接続前の cache には位置 `1` と終了理由 `abandoned` が反映される。
- 再接続後も開始時と同じ session ID に位置 `1` と `abandoned` が保存される。
- 対象 Deck の保存済みセッションは、その ID の1件だけである。

<a id="firestore-study-session-05"></a>

### FIRESTORE-STUDY-SESSION-05 別Deckの未送信書込とともにやり直しを再接続後に完了する

カテゴリ: `batch`

区分: 正常系

Given:

- 本人の2つの Deck にそれぞれ3枚のカードがある。
- 対象 Deck の位置 `1` を同期済みで、購読を解除し、ネットワーク停止とメモリ上の学習状態の破棄を行っている。

When:

- オフラインのまま再購読する。
- 別 Deck の学習を開始し、その書込が未送信のまま対象 Deck の学習を最初からやり直す。その後、再接続して保存完了を待つ。

Then:

- cache から対象 Deck の以前の位置を復元できる。
- 別 Deck の開始と対象 Deck のやり直しは cache に反映されるが、操作の Promise は再接続後の保存成功まで完了しない。
- 別 Deck はその Deck のカード順序を保持し、対象 Deck は旧セッションと異なる ID・位置 `0` になる。
- 再接続後、対象 Deck の新セッションは未終了、旧セッションは `abandoned` で保存される。

<a id="firestore-study-session-06"></a>

### FIRESTORE-STUDY-SESSION-06 不正な保存データが混在しても有効な学習を復元してやり直せる

カテゴリ: `read`

区分: 異常系

Given:

- 本人の有効なセッションと、同じ UID だが必要な学習情報を欠き `answers: []` だけを持つ不正な document が保存されている。
- 購読は解除済みで、メモリ上の学習状態は空である。

When:

- 再購読して有効なセッションを復元し、その Deck の学習を最初からやり直す。

Then:

- 有効な session ID を再開対象として取得でき、新しい学習は未終了のセッションとして保存される。
- 不正な document による購読エラーは通知されない。

<a id="firestore-study-session-07"></a>

### FIRESTORE-STUDY-SESSION-07 次のカードへ進めた操作が重複してもカードを飛ばさない

カテゴリ: `write`

区分: 正常系

Given:

- 本人の3枚の学習が1枚目、位置 `0` にある。

When:

- 次のカードへ進めて保存し、その後、進む前のセッションと位置に対する同じ操作をもう一度処理する。

Then:

- 最初の操作は受け付けられ、2枚目の位置 `1` が保存・購読反映される。
- session ID・カード順序・開始日時を保持し、終了日時・終了理由は `null` のままである。
- 重複した操作はセッション不一致のエラーで reject し、保存内容は最初の進行保存後と同一である。3枚目へは進まない。

<a id="firestore-study-session-08"></a>

### FIRESTORE-STUDY-SESSION-08 学習を再開した時刻だけを更新し順序と位置を維持する

カテゴリ: `write`

区分: 正常系

Given:

- 本人の未終了セッションが位置 `1` で保存されている。
- 再開する時刻は、直前に保存した lastStudiedAt より後である。

When:

- カードを進めずに再開時刻を記録し、保存完了後に再購読する。

Then:

- lastStudiedAt が再開時刻、updatedAt がサーバー確定時刻に変わり、session ID・カード順序・位置・開始日時・作成日時・終了状態は変わらない。
- 再購読後も同じ session ID・順序・位置 `1` を取得でき、最終学習時刻は記録した再開時刻である。

<a id="firestore-study-session-09"></a>

### FIRESTORE-STUDY-SESSION-09 古い学習の更新時刻に惑わされずDeckごとに最新のセッションを復元する

カテゴリ: `read`

区分: 正常系

Given:

- 本人の保存済みセッションが次の状態で存在し、メモリ上の学習状態は空である。時刻は比較用の Unix epoch からのミリ秒とする。

| セッション | Deck | 開始日時・作成日時 | 最終学習日時 | 位置 | 終了状態 |
| --- | --- | --- | --- | --- | --- |
| 旧セッション | 対象 Deck | `1000` | `3000` | `1` | 未終了 |
| 新セッション | 対象 Deck | `2000` | `2000` | `2` | 未終了 |
| 別 Deck のセッション | 別 Deck | `1000` | `3000` | `1` | 未終了 |

When:

- 本人の学習を購読して保存済みのセッションを復元する。

Then:

- 対象 Deck は新セッションの ID と位置 `2` を再開対象にする。旧セッションの最終学習日時の方が新しくても選び直さない。
- 別 Deck は別セッションの ID と位置 `1` を独立して復元できる。

<a id="firestore-study-session-10"></a>

### FIRESTORE-STUDY-SESSION-10 最新の学習が終了済みなら古い未終了セッションも復元しない

カテゴリ: `read`

区分: 正常系

Given:

- 本人の同じ Deck に、新しいセッションが位置 `2`、古い未終了セッションが位置 `0` で保存されている。作成日時は旧セッションの方が古い。
- 新しいセッションを、下表の終了理由で終了済みにしている。

| 終了操作 | 終了理由 |
| --- | --- |
| 最後のカードを完了する | `completed` |
| 明示的に学習を中断する | `abandoned` |

When:

- 終了した新セッションの位置 `2` と終了理由 `null` を指定した遅延した進行更新を、本番の進行書き込み操作で個別に保存し、その後、再購読する。

Then:

- 最後のカードの完了操作は成功を返し、中断操作も正常に完了する。遅延更新後も新セッションの終了理由と終了日時は維持される。
- 古いセッションは保存上は未終了のままでも、初回 snapshot の処理後に対象 Deck の再開対象は存在しない。
- 終了した新セッションも、古い未終了セッションも再開対象に戻らない。

<a id="firestore-study-session-11"></a>

### FIRESTORE-STUDY-SESSION-11 購読をやり直さず保存された進行位置を反映する

カテゴリ: `read`

区分: 正常系

Given:

- 本人の学習が位置 `0` で保存され、同じセッションを購読している。

When:

- アプリケーションの進行操作を経由せず、SDK から保存済みセッションの位置を `1` に変更し、lastStudiedAt と serverTimestamp の updatedAt を設定する。

Then:

- 購読を解除・再登録せずに、再開対象の位置が `1` になる。
- session ID とカード順序は変わらず、最終学習時刻は保存した lastStudiedAt になる。

<a id="firestore-study-session-12"></a>

### FIRESTORE-STUDY-SESSION-12 保存された終了を反映し別Deckの学習は維持する

カテゴリ: `read`

区分: 正常系

Given:

- 本人の対象 Deck は位置 `2`、別 Deck は1枚のカードの位置 `0` で未終了セッションを保存し、どちらも購読している。

When:

- アプリケーションの終了操作を経由せず、SDK から対象セッションに終了日時・更新日時と、下表の終了理由を保存する。

| 保存する終了理由 | 対象 Deck の結果 | 別 Deck の結果 |
| --- | --- | --- |
| `completed` | 再開対象から外れる | 同じ ID・位置 `0`・未終了状態を維持する |
| `abandoned` | 再開対象から外れる | 同じ ID・位置 `0`・未終了状態を維持する |

Then:

- 購読をやり直さず、対象 Deck だけが再開対象から外れる。
- 対象セッションは物理削除されず、位置 `2` と指定した終了理由・終了日時を保存したままである。
- 別 Deck のセッションは引き続き再開対象として取得でき、保存状態も未終了のままである。

<a id="firestore-study-session-13"></a>

### FIRESTORE-STUDY-SESSION-13 オフラインで完了した学習を重複なく同期し再開対象に戻さない

カテゴリ: `batch`

区分: 正常系

Given:

- 本人の学習を最後のカード、位置 `2` まで保存・購読済みであり、ネットワークが無効である。

When:

- 最後のカードの完了を要求する。
- 購読を解除してメモリ上の学習状態を破棄し、再接続して未送信書込の完了を待ってから再購読する。

Then:

- 完了操作の Promise はオフライン中に完了せず、再接続後の保存成功で完了したセッションと終了理由 `completed` に resolve する。
- 再接続前の cache に位置 `2`、終了理由 `completed`、Timestamp の終了日時が反映される。
- 再接続後も開始時と同じ session ID に位置 `2` と完了状態・終了日時が保存される。
- 対象 Deck の保存済みセッションは、その ID の1件だけである。
- 再購読の初回 snapshot 処理後も、完了したセッションは再開対象にならない。

<a id="firestore-study-session-14"></a>

### FIRESTORE-STUDY-SESSION-14 学習対象が0枚ならセッションを作成せず既存の学習も中断しない

カテゴリ: `write`

区分: 正常系

Given:

- 本人の対象 Deck が、下表のいずれかの状態である。

| 既存セッション | 保存状態 |
| --- | --- |
| なし（`false`） | 対象 Deck のセッションは0件 |
| あり（`true`） | 未終了のセッション1件が位置 `1` で保存されている |

When:

- 学習対象のカードが0枚の状態で、その Deck の学習開始を要求する。

Then:

- 開始操作は `undefined` に resolve し、新しいセッションは作成されない。
- 既存セッションの有無の両方で、保存済み ID 一覧と再開対象を確認する。既存セッションがなければ、保存件数は0件で再開対象も存在しない。
- 既存セッションがあれば、保存内容は操作前と完全に同じである。同じ ID・位置 `1` の再開対象を維持し、中断や更新日時の変更も発生しない。

<a id="firestore-study-session-15"></a>

### FIRESTORE-STUDY-SESSION-15 不正なカード順序をPromise の reject で拒否し保存済みの学習を維持する

カテゴリ: `write`

区分: 異常系

Given:

- 本人の有効な未終了セッションを保存・購読済みである。

When:

- 同じ Deck の学習を、重複したカード ID の順序、または空文字のカード ID を含む順序で開始する。

Then:

- Adapter は入力検証エラーで Promise を reject する。Rules の認可エラーではない。
- 対象 Deck の保存済みセッションは元の1件だけで、保存内容と再開対象は操作前と変わらない。

<a id="firestore-study-session-16"></a>

### FIRESTORE-STUDY-SESSION-16 所有者が変わった後の書込をPromise の reject で拒否する

カテゴリ: `write`

区分: 異常系

Given:

- UID `uid` の未終了セッションを位置 `0` で保存・購読済みである。
- アプリケーションの認証状態が別 UID に変わり、元の学習状態がまだ残っている。

When:

- 元の UID での再開始、位置 `1` への変更、次のカードへの進行保存、中断、再開時刻の更新をそれぞれ要求する。

Then:

- 各操作は所有者変更のエラーで Promise を reject する。Adapter の拒否であり、Rules の認可は検証しない。
- 対象 Deck の保存済みセッションは元の1件だけで、保存内容と再開対象は操作前と変わらない。

<a id="firestore-study-session-17"></a>

### FIRESTORE-STUDY-SESSION-17 同期時刻と学習日時を分離して履歴と再開状態を共有する

カテゴリ: `read`

区分: 正常系

Given:

- Store が空で、本人の開始履歴と完了履歴を購読している。StudySession のネットワーク購読はまだ開始していない。

When:

- StudySession の購読を明示的に開始してから、2枚の順序と開始日時・最終学習日時 `1000` を保存し、サーバーの保存成功を待つ。
- 一方の履歴購読だけを停止し、別 UID の履歴購読を追加する。最終位置 `1`、終了理由 `completed`、学習日時 `2000` の完了状態を保存する。

Then:

- 別 UID の履歴購読はレコードを通知せず、既存の Store の所有者や学習状態を変更しない。StudySession の購読開始後は再開状態と残った履歴の更新が継続する。最終学習日時は指定した発生時刻であり、updatedAt はサーバー Timestamp となる。終了済みセッションは履歴に残り、再開対象からは消える。

<a id="firestore-study-session-18"></a>

### FIRESTORE-STUDY-SESSION-18 不正な位置変更で保存済みの学習を変更しない

カテゴリ: `write`

区分: 異常系

Given:

- 本人の3枚の学習を開始・保存・購読済みであり、位置 `1` に到達している。
- 変更先の位置は `-1`、`0`、`1`、`1.5`、`3`、`NaN`、`Infinity` の各入力とする。

When:

- 指定した位置への変更を要求し、未送信の書き込みの完了を待つ。

Then:

- 位置変更は `false` を返す。保存済みのセッションは更新日時を含めて操作前と同一である。
- 公開 query は操作前と同じ session ID、順序、位置 `1` を返す。
