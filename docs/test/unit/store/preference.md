# Preference Store 単体テスト仕様書

## 目的

設定の初期利用、部分変更、操作による切り替え、再起動後の復元、および既存設定を失わない補完・互換復元を確認する。画面への描画、ブラウザーの Storage 実装、保存 JSON の内部構造は判定対象にしない。

関連仕様: [PLAYWRIGHT-STUDY-SESSION-15](../../integration/playwright/study-session.md#playwright-study-session-15)、[SETTINGS-06](../../e2e/settings.md#settings-06)、[PLAYWRIGHT-DECK-VIEW-22](../../integration/playwright/deck-view.md#playwright-deck-view-22)

共通の検証前提は [AGENTS.md](./AGENTS.md) を参照する。

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| UNIT-STORE-PREF-01 | initial | 正常系 | [保存設定がない初回利用では標準の設定を提供する](#unit-store-pref-01) |
| UNIT-STORE-PREF-02 | state-change | 正常系 | [一部の設定を変更しても未指定の設定を維持する](#unit-store-pref-02) |
| UNIT-STORE-PREF-03 | state-change | 正常系 | [切り替え操作は対象設定だけをオン・オフする](#unit-store-pref-03) |
| UNIT-STORE-PREF-04 | persistence | 正常系 | [変更した設定を再起動後も利用できる](#unit-store-pref-04) |
| UNIT-STORE-PREF-05 | validation | 正常系 / 異常系 | [数値設定の境界を受け付け、不正値だけを既定値へ戻す](#unit-store-pref-05) |
| UNIT-STORE-PREF-06 | persistence | 正常系 / 異常系 | [互換性のある保存設定は不足・不正な項目だけを補完する](#unit-store-pref-06) |
| UNIT-STORE-PREF-07 | compatibility | 正常系 | [旧標準スワイプ配置を更新し、利用者の有効な割り当ては維持する](#unit-store-pref-07) |
| UNIT-STORE-PREF-08 | persistence | 異常系 | [読み込めない保存設定でも初期設定で利用を開始できる](#unit-store-pref-08) |
| UNIT-STORE-PREF-09 | state-change | 正常系 | [確定したタグ選択は入力元の後編集で変わらない](#unit-store-pref-09) |

<a id="unit-store-pref-01"></a>

### UNIT-STORE-PREF-01 保存設定がない初回利用では標準の設定を提供する

カテゴリ: `initial`

区分: 正常系

Given:

保存設定が存在しない新しい実行環境である。

When:

設定モデルを初期化して現在の設定を取得する。

Then:

言語は system、サンプルデックの読み込みは有効、ダークモード・全画面・スワイプ時フィードバックはオフ、裏面文字サイズは 0、カード変更時に裏面を隠す設定はオンである。学習枚数上限は 10、カード間隔は 60、選択タグは空であり、シャッフル・復習期日による選定・裏面表示の保持・自動再生での開始はオフである。View Mode はオフで、その切り替えボタン・Help・編集リンク・戻るボタン・スキップ・スワイプボタン・再生コントロール・カード詳細は表示する設定で、裏面テキストのスワイプオーバーレイは表示しない設定である。スワイプの上・下・左・右にはそれぞれ Easy・Hard・Again・Good が割り当てられる。

<a id="unit-store-pref-02"></a>

### UNIT-STORE-PREF-02 一部の設定を変更しても未指定の設定を維持する

カテゴリ: `state-change`

区分: 正常系

Given:

言語 en、サンプルデック読み込み無効、ダークモードオン、学習枚数上限 25、カード間隔 15、選択タグ typescript、Help 非表示に変更済みである。同一グループ内の対象外の設定も既定値から変更し、編集リンクは表示する設定である。

When:

次の部分変更を、それぞれ同じ変更前の状態から行う。

| 変更対象 | 指定する内容 |
| --- | --- |
| 言語 | system、en、ja の各値 |
| 外観 | 裏面文字サイズを 2 にする |
| 学習 | 学習枚数上限を 20 にする |
| 操作表示 | 編集リンクを非表示にする |
| 選択タグ | go のみにする、または空にする |
| サンプルデック | 読み込みを有効にする |

Then:

指定した設定だけが変更され、同一グループ内を含めて未指定の設定は変更前の値を保つ。タグは追記ではなく選択した集合に置き換わり、空の指定ではすべて解除される。

<a id="unit-store-pref-03"></a>

### UNIT-STORE-PREF-03 切り替え操作は対象設定だけをオン・オフする

カテゴリ: `state-change`

区分: 正常系

Given:

対象設定がオンの場合とオフの場合を用意し、言語やカード間隔などの対象外の設定も既定値から変更しておく。対象は View Mode、View Mode 切り替えボタンの表示、編集リンク、Help、戻るボタン、スキップ、スワイプボタン、再生コントロール、カード詳細である。

When:

各対象の切り替え操作を 1 回行う。ダークモードについては切り替えではなく、オン・オフの各値を指定する設定操作を行う。

Then:

切り替え対象は元と反対の値になり、ダークモードは指定値になる。対象外の設定は変更されない。

<a id="unit-store-pref-04"></a>

### UNIT-STORE-PREF-04 変更した設定を再起動後も利用できる

カテゴリ: `persistence`

区分: 正常系

Given:

言語、外観、学習、操作表示を既定値から変更して保存している。代表値は言語 ja、ダークモードオン、学習枚数上限 25、カード間隔 15、選択タグ go、View Mode オン、編集リンク非表示とし、言語は system と en も確認する。

When:

保存した内容だけを引き継いだ新しい実行環境で設定を読み込む。

Then:

変更した設定と未変更の設定の値が再起動前に一致する。

<a id="unit-store-pref-05"></a>

### UNIT-STORE-PREF-05 数値設定の境界を受け付け、不正値だけを既定値へ戻す

カテゴリ: `validation`

区分: 正常系 / 異常系

Given:

学習枚数上限 25、カード間隔 15、裏面文字サイズ 2、ダークモードオンである。各入力を独立して検証する。

| 設定 | そのまま受け付ける値 | 不正として扱う値 | 不正時の値 |
| --- | --- | --- | --- |
| 学習枚数上限 | 0、100 | -1、101、1.5 | 10 |
| カード間隔 | 0、60、0.5 | -1、61 | 60 |
| 裏面文字サイズ | 0、1.5 | -1 | 0 |

When:

表の値と、正常な言語設定 ja を同時に設定する。

Then:

有効な入力はその値になり、不正な入力は表の既定値になる。不正値は変更前の値を維持する「無視」でも、上限・下限への丸めでもない。正常な言語変更は反映され、未指定のダークモードはオンのままである。

<a id="unit-store-pref-06"></a>

### UNIT-STORE-PREF-06 互換性のある保存設定は不足・不正な項目だけを補完する

カテゴリ: `persistence`

区分: 正常系 / 異常系

Given:

バージョン 1 の保存設定がある。各行で不足・不正にする項目以外は、ダークモードオン、選択タグ typescript、スワイプボタン非表示などの正常な変更済み設定を保存している。次の条件を独立して用意する。

| 保存設定の状態 | 補完される内容 |
| --- | --- |
| 言語・View Mode・Help・編集リンク・戻るボタン・スキップ・裏面オーバーレイの項目がない | 各項目の標準設定 |
| 学習枚数上限だけが 101 | 学習枚数上限 10 |
| 言語だけが未対応の値 | 言語 system |
| 言語だけが空文字 | 言語 system |
| 外観設定のグループがない | ダークモード・全画面・スワイプ時フィードバックはオフ、裏面文字サイズは 0、カード変更時に裏面を隠す設定はオン |

When:

新しい実行環境で保存設定を読み込む。

Then:

不足・不正な項目だけが表の値で補完され、それ以外の正常な保存設定は維持される。1 項目の問題を理由に設定全体を初期化しない。

<a id="unit-store-pref-07"></a>

### UNIT-STORE-PREF-07 旧標準スワイプ配置を更新し、利用者の有効な割り当ては維持する

カテゴリ: `compatibility`

区分: 正常系

Given:

バージョン 1 の保存設定があり、言語 ja、ダークモードオン、カード間隔 15、スワイプボタン非表示も保存されている。各行を独立して用意する。

| 保存された上・下・左・右 | 復元後の上・下・左・右 |
| --- | --- |
| GoToNextCardMastered / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | RateEasy / RateHard / RateAgain / RateGood |
| GoBack / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | GoBack / RateHard / RateAgain / GoToNextCard |
| RateHard / GoToNextCardNotMastered / GoToPrevCard / GoToNextCard | RateHard / RateHard / RateAgain / GoToNextCard |
| RateGood / RateAgain / RateEasy / RateHard | RateGood / RateAgain / RateEasy / RateHard |

When:

保存設定を読み込む。

Then:

割り当ては表に一致する。旧標準の 4 方向がそろう場合だけ新標準へ一括更新し、カスタム配置では廃止された割り当てだけを既定値で補う。有効な割り当てと言語・外観・学習設定・操作表示は維持される。

<a id="unit-store-pref-08"></a>

### UNIT-STORE-PREF-08 読み込めない保存設定でも初期設定で利用を開始できる

カテゴリ: `persistence`

区分: 異常系

Given:

新しい実行環境であり、保存設定が次のいずれかになっている。各条件を独立して検証する。

- 未対応のバージョン 2 として保存されている。
- JSON として読めない。
- 設定全体が文字列などの互換性のない値である。
- 設定として認識できない形式で保存されている。

When:

保存設定を読み込む。

Then:

現在の初期設定を取得でき、読み込みの失敗が利用側へ例外として伝播しない。これは起動時の復帰を保証するケースであり、読み込み前からある変更済みの設定を必ず初期化することや、保存データの物理削除は保証しない。

<a id="unit-store-pref-09"></a>

### UNIT-STORE-PREF-09 確定したタグ選択は入力元の後編集で変わらない

カテゴリ: `state-change`

区分: 正常系

Given:

入力元で作ったタグ一覧 go、typescript を使って設定を確定済みである。

When:

設定変更操作を行わずに、入力元のタグ一覧へ rust を追加する、またはタグを取り除く。各条件を独立して検証する。

Then:

現在の選択タグは確定した go、typescript のままである。
