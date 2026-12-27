# 学習開始画面 Playwright 結合テスト仕様書

## 目的

学習開始画面を入口とした Playwright テストで、対象 Deck と学習条件に基づく開始、対象なしと開始失敗の案内を確認する。検証境界と実行前提は [AGENTS.md](./AGENTS.md) に従う。

## テストケース

| ID | カテゴリ | 区分 | テストケース |
| --- | --- | --- | --- |
| PLAYWRIGHT-STUDY-SESSION-START-01 | interaction | 正常系 | [学習を開始する](#playwright-study-session-start-01) |
| PLAYWRIGHT-STUDY-SESSION-START-02 | render | 正常系 | [対象がない場合に理由を示す](#playwright-study-session-start-02) |
| PLAYWRIGHT-STUDY-SESSION-START-03 | interaction | 異常系 | [開始に失敗した場合に復旧できる](#playwright-study-session-start-03) |
| PLAYWRIGHT-STUDY-SESSION-START-04 | interaction | 正常系 | [学習タグと上限を開始対象へ反映する](#playwright-study-session-start-04) |
| PLAYWRIGHT-STUDY-SESSION-START-05 | interaction | 正常系 | [開始操作時点の Card・設定・時刻で選び直す](#playwright-study-session-start-05) |
| PLAYWRIGHT-STUDY-SESSION-START-06 | interaction | 正常系 | [復習期限・シャッフル・上限で出題を選ぶ](#playwright-study-session-start-06) |
| PLAYWRIGHT-STUDY-SESSION-START-07 | interaction | 正常系 | [期限・画面復帰・状態変更で件数を更新する](#playwright-study-session-start-07) |
| PLAYWRIGHT-STUDY-SESSION-START-08 | interaction | 正常系 | [学習用と閲覧用のタグ条件を混ぜない](#playwright-study-session-start-08) |
| PLAYWRIGHT-STUDY-SESSION-START-09 | interaction | 正常系 | [アカウント変更後に元の Deck の学習を開始しない](#playwright-study-session-start-09) |
| PLAYWRIGHT-STUDY-SESSION-START-10 | interaction | 正常系 | [開始とやり直しの保存待ち中に重ねて開始しない](#playwright-study-session-start-10) |
| PLAYWRIGHT-STUDY-SESSION-START-11 | interaction | 正常系 | [Restart から新しい学習の先頭を表示する](#playwright-study-session-start-11) |
| PLAYWRIGHT-STUDY-SESSION-START-12 | interaction | 異常系 | [Restart の保存失敗後も以前の学習を保持する](#playwright-study-session-start-12) |
| PLAYWRIGHT-STUDY-SESSION-START-13 | render | 異常系 | [学習結果の取得失敗を対象0件と扱わない](#playwright-study-session-start-13) |
| PLAYWRIGHT-STUDY-SESSION-START-14 | interaction | 正常系 | [折りたたまれた学習タグを選ぶと自動保存する](#playwright-study-session-start-14) |
| PLAYWRIGHT-STUDY-SESSION-START-15 | interaction | 正常系 | [対象0件では開始操作を無効にする](#playwright-study-session-start-15) |
| PLAYWRIGHT-STUDY-SESSION-START-16 | interaction | 正常系 | [開いた開始画面で復習期限を越えると件数を更新する](#playwright-study-session-start-16) |
| PLAYWRIGHT-STUDY-SESSION-START-17 | render | 正常系 | [現在の学習オプションを表示する](#playwright-study-session-start-17) |
| PLAYWRIGHT-STUDY-SESSION-START-18 | interaction | 正常系 | [学習オプションの変更で開始前に件数を更新する](#playwright-study-session-start-18) |
| PLAYWRIGHT-STUDY-SESSION-START-19 | interaction | 正常系 | [変更した学習オプションで開始し設定画面にも反映する](#playwright-study-session-start-19) |
| PLAYWRIGHT-STUDY-SESSION-START-20 | render | 正常系 | [最大カード数で対象を絞ると上限を示す](#playwright-study-session-start-20) |
| PLAYWRIGHT-STUDY-SESSION-START-21 | interaction | 正常系 | [320幅で学習オプションに到達でき開始操作を表示し続ける](#playwright-study-session-start-21) |
| PLAYWRIGHT-STUDY-SESSION-START-22 | interaction | 正常系 | [文字を200%に拡大しても上限と開始操作を表示する](#playwright-study-session-start-22) |
| PLAYWRIGHT-STUDY-SESSION-START-23 | render | 正常系 | [デスクトップの日本語件数を簡潔に1行で表示する](#playwright-study-session-start-23) |
| PLAYWRIGHT-STUDY-SESSION-START-24 | interaction | 正常系 | [閉じたタグ欄の下に学習オプションを表示し、開いても学習を始めない](#playwright-study-session-start-24) |

<a id="playwright-study-session-start-01"></a>

### PLAYWRIGHT-STUDY-SESSION-START-01 学習を開始する

カテゴリ: `interaction`

区分: 正常系

Given:

- 対象 Deck に学習対象の Card があり、開始に必要な処理は成功する。

When:

- 学習開始画面で開始を選ぶ。

Then:

- 同じ Deck の最初の学習対象が学習画面に表示される。

<a id="playwright-study-session-start-02"></a>

### PLAYWRIGHT-STUDY-SESSION-START-02 対象がない場合に理由を示す

カテゴリ: `render`

区分: 正常系

Given:

- 対象 Deck の学習対象は、次のいずれかの理由で0件である。判定時刻とタイムゾーンは固定する。
  - 学習タグに一致する Card がない。
  - Deck に Card がない。
  - 学習タグは未選択で、復習スケジュールに従う ON である。Card はあるが、すべての次回復習日時が判定時刻より後である。
- 画面は320×568とし、復習スケジュールによる0件は英語と日本語で確認する。

When:

- 学習開始画面を開く。

Then:

- 学習対象がないことを表示し、対象のないセッションを開始したかのように表示しない。開始操作は無効である。
- 理由ごとに異なる案内を表示する。タグの場合はフィルターに一致する Card がないこと、Card がない場合はこの端末に Card がないことを示す。
- 復習スケジュールの場合はフィルターに一致しないとは表示せず、最も早い次回復習日時を表示言語の形式で示す。
- 案内は省略されずに表示する。

<a id="playwright-study-session-start-03"></a>

### PLAYWRIGHT-STUDY-SESSION-START-03 開始に失敗した場合に復旧できる

カテゴリ: `interaction`

区分: 異常系

Given:

- 学習対象はあるが、開始に必要な処理が失敗する。

When:

- 学習開始画面で開始を選ぶ。

Then:

- 失敗と復旧のための操作が表示され、学習が始まったと誤認させない。

<a id="playwright-study-session-start-04"></a>

### PLAYWRIGHT-STUDY-SESSION-START-04 学習タグと上限を開始対象へ反映する

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面に、タグが異なる Card と選択中の学習タグがあり、選択に一致する Card は正の上限より多い。
- 学習上限は正の値・0・1 の各条件で確認し、開始の保存先は成功を返す。

When:

- 選択中の条件で学習を開始する。

Then:

- 選択した学習タグに一致する Card だけを出題する。正の上限では設定枚数、0では条件に合う全 Card、1では先頭の Card だけを対象にする。
- 開始画面の件数と始まった学習の Card 数が一致し、先頭 Card の表面を表示する。

<a id="playwright-study-session-start-05"></a>

### PLAYWRIGHT-STUDY-SESSION-START-05 [TODO] 開始操作時点の Card・設定・時刻で選び直す

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面を表示した後に Card、設定、時刻のいずれかが変わり、学習対象条件が変化している。開始の保存先は成功を返す。

When:

- 現在選択中の学習タグで開始する。

Then:

- 表示を開いた時点の古い条件ではなく、開始した時点の Card・設定・時刻と選択中のタグで出題する。

<a id="playwright-study-session-start-06"></a>

### PLAYWRIGHT-STUDY-SESSION-START-06 復習期限・シャッフル・上限で出題を選ぶ

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面に、期限が過去・現在・未来の Card と未評価 Card があり、判定時刻は既知である。
- 間隔反復とシャッフルの ON / OFF、学習上限の各条件を選べ、開始の保存先は成功を返す。

When:

- 選択した条件で新しい学習を開始する。

Then:

- 間隔反復 ON では期限が現在以前の Card を古い期限順に優先し、次に未評価 Card を選ぶ。同順位は標準順を維持し、未来期限は除外する。
- 間隔反復 ON のシャッフルは上限内に選んだ Card だけを並べ替える。
- 間隔反復 OFF では未来期限も含む全候補を標準順で選ぶ。シャッフル ON では全候補を並べ替えてから上限を適用する。

<a id="playwright-study-session-start-07"></a>

### PLAYWRIGHT-STUDY-SESSION-START-07 [TODO] 期限・画面復帰・状態変更で件数を更新する

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面に復習期限が既知の Card と設定があり、間隔反復は ON である。匿名・通常アカウントのそれぞれで確認する。

When:

- 期限到来、画面復帰、Card または設定の変更を迎える。時計の前進・後退も確認する。

Then:

- その時点の Card・設定・時刻で対象件数を更新する。期限前は対象外の評価済み Card が期限到来時に対象に戻る。

<a id="playwright-study-session-start-08"></a>

### PLAYWRIGHT-STUDY-SESSION-START-08 [TODO] 学習用と閲覧用のタグ条件を混ぜない

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面にタグが異なる Card があり、学習条件と Card 一覧・Deck 閲覧の条件は異なる。

When:

- 学習対象を確認してから Card 一覧と Deck 閲覧を開く。

Then:

- 学習対象件数には学習条件を使い、一覧と閲覧には独立した Card フィルターを使う。画面移動で両方の条件を上書きしない。

<a id="playwright-study-session-start-09"></a>

### PLAYWRIGHT-STUDY-SESSION-START-09 [TODO] アカウント変更後に元の Deck の学習を開始しない

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面を開いた後にアカウントが切り替わり、元の Deck は現在のアカウントの対象ではない。

When:

- 元の Deck の開始操作を試みる。

Then:

- 元の Deck の学習画面へ進まず、元のアカウント向けの新しい学習を開始しない。

<a id="playwright-study-session-start-10"></a>

### PLAYWRIGHT-STUDY-SESSION-START-10 [TODO] 開始とやり直しの保存待ち中に重ねて開始しない

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面に学習対象があり、開始またはやり直しの保存先は未完了の後に成功を返す。

When:

- 開始し、結果を待つ間に同じ開始操作を重ね、その後に成功結果が届く。

Then:

- 待機中は学習画面へ進まず、重ねた操作で別の学習を作り始めない。待機中は学習タグ・学習オプション・開始操作を変更できない。成功後に対象学習の先頭へ進む。

<a id="playwright-study-session-start-11"></a>

### PLAYWRIGHT-STUDY-SESSION-START-11 [TODO] Restart から新しい学習の先頭を表示する

カテゴリ: `interaction`

区分: 正常系

Given:

- 以前の学習が途中まで進んだ Deck の Restart から学習開始画面を開き、開始の保存先は成功を返す。

When:

- 新しい学習を開始する。

Then:

- 以前の位置へ Continue せず、新しく選んだ対象の先頭 Card の表面を表示する。

<a id="playwright-study-session-start-12"></a>

### PLAYWRIGHT-STUDY-SESSION-START-12 [TODO] Restart の保存失敗後も以前の学習を保持する

カテゴリ: `interaction`

区分: 異常系

Given:

- 以前の学習が途中まで進んだ Deck の Restart から学習開始画面を開いている。新しい学習の保存先は一度失敗し、再試行では成功する。

When:

- 新しい学習を開始し、失敗後に再試行する。

Then:

- 失敗を通知して再試行でき、失敗時点では以前の学習の Card・順序・現在位置を失わない。成功後に新しい学習へ進む。

<a id="playwright-study-session-start-13"></a>

### PLAYWRIGHT-STUDY-SESSION-START-13 [TODO] 学習結果の取得失敗を対象0件と扱わない

カテゴリ: `render`

区分: 異常系

Given:

- 学習開始画面の対象 Deck に Card があるが、復習予定の判定に必要な学習結果は取得失敗を返す。

When:

- 学習開始画面を表示する。

Then:

- 取得できない旨を表示し、未評価または対象0件の正常な結果として表示しない。

<a id="playwright-study-session-start-14"></a>

### PLAYWRIGHT-STUDY-SESSION-START-14 [TODO] 折りたたまれた学習タグを選ぶと自動保存する

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面の対象 Deck に複数のタグがあり、未選択の対象タグは折りたたまれている。タグ条件の保存先は成功を返す。

When:

- タグ欄を開いて追加のタグを展開し、対象タグを選ぶ。

Then:

- 選んだタグと対象件数を表示し、保存ボタンを使わず条件を保存する。実保存からの再読み込みはこの境界では確認しない。

<a id="playwright-study-session-start-15"></a>

### PLAYWRIGHT-STUDY-SESSION-START-15 [TODO] 対象0件では開始操作を無効にする

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面の対象 Deck に Card はあるが、学習タグに一致する Card はない。

When:

- 学習開始画面を表示し、開始操作を試みる。

Then:

- 対象0件を表示して開始ボタンを無効にする。新しい学習や再開対象は追加せず、学習画面へ進まない。

<a id="playwright-study-session-start-16"></a>

### PLAYWRIGHT-STUDY-SESSION-START-16 開いた開始画面で復習期限を越えると件数を更新する

カテゴリ: `interaction`

区分: 正常系

Given:

- 匿名の Deck に Easy で評価済みの Card と未評価 Card が1枚ずつある。実際の FSRS 計算で得た期限を Card の公開された分単位の Next review 表示で確認し、学習開始画面では Start 1 card を利用できる。間隔反復は ON、シャッフルと自動再生は OFF である。

When:

- 表示された復習予定の分の1分前へ時計を移し、画面へフォーカスを戻す。開始画面を開いたまま2分経過する。

Then:

- 期限前は Start 1 card のままとなる。
- 期限の分全体を越えると Start 2 cards を利用でき、開始すると期限を迎えた評価済み Card を先頭に表示する。

<a id="playwright-study-session-start-17"></a>

### PLAYWRIGHT-STUDY-SESSION-START-17 現在の学習オプションを表示する

カテゴリ: `render`

区分: 正常系

Given:

- 設定はシャッフル ON、最大カード数2、復習スケジュールに従う OFF である。

When:

- 学習開始画面を開く。

Then:

- 学習オプションにシャッフル・最大カード数・復習スケジュールの現在値を表示し、すべての Deck に適用される設定であることを示す。

<a id="playwright-study-session-start-18"></a>

### PLAYWRIGHT-STUDY-SESSION-START-18 学習オプションの変更で開始前に件数を更新する

カテゴリ: `interaction`

区分: 正常系

Given:

- 学習開始画面の Deck に、期限が過去の Card、期限が未来の Card、未評価 Card が1枚ずつある。最大カード数10、復習スケジュールに従う OFF で、3枚を対象として表示している。

When:

- 学習オプションで復習スケジュールに従うを ON にし、続けて最大カード数を1にする。

Then:

- 復習スケジュールに従う ON の後は未来期限の Card を除いた2枚を、最大カード数1の後は1枚を対象件数と開始操作に表示する。学習はまだ開始しない。

<a id="playwright-study-session-start-19"></a>

### PLAYWRIGHT-STUDY-SESSION-START-19 変更した学習オプションで開始し設定画面にも反映する

カテゴリ: `interaction`

区分: 正常系

Given:

- PLAYWRIGHT-STUDY-SESSION-START-18 と同じ Deck と設定で学習開始画面を開いており、開始の保存先は成功を返す。

When:

- 学習オプションでシャッフルと復習スケジュールに従うを ON、最大カード数を1にして開始し、その後に設定画面を開く。

Then:

- 始まった学習は期限が過去の Card 1枚だけを含む。設定画面はシャッフル ON、最大カード数1、復習スケジュールに従う ON を表示する。

<a id="playwright-study-session-start-20"></a>

### PLAYWRIGHT-STUDY-SESSION-START-20 最大カード数で対象を絞ると上限を示す

カテゴリ: `render`

区分: 正常系

Given:

- 学習タグに一致する Card が3枚あり、最大カード数は2である。

When:

- 学習開始画面を開く。

Then:

- 最大カード数で3枚中2枚に絞ったことを表示し、一致件数だけの案内は表示しない。

<a id="playwright-study-session-start-21"></a>

### PLAYWRIGHT-STUDY-SESSION-START-21 320幅で学習オプションに到達でき開始操作を表示し続ける

カテゴリ: `interaction`

区分: 正常系

Given:

- 320×568の画面で、学習タグに一致する3枚を最大カード数2で絞った学習開始画面を開く。操作は英語で確認し、文言が長く省略されやすい上限の案内は日本語でも確認する。
- 学習開始画面の入力はチェックボックス・ラジオ・スイッチ・スライダーだけでテキスト入力がないため、ソフトウェアキーボード表示時の確認ケースは設けない。

When:

- 画面の末尾までスクロールし、学習オプションで復習スケジュールに従うを ON にする。

Then:

- 開始操作は常に画面内に表示し、上限の案内は省略されずに表示する。
- 末尾までスクロールすると、3つの学習オプションはすべて固定表示のセッション概要より上にあり、操作した値が反映される。

<a id="playwright-study-session-start-22"></a>

### PLAYWRIGHT-STUDY-SESSION-START-22 文字を200%に拡大しても上限と開始操作を表示する

カテゴリ: `interaction`

区分: 正常系

Given:

- 390×844の画面で、学習タグに一致する未評価の11枚を最大カード数10で絞った学習開始画面を開く。「復習スケジュールに従う」は OFF とし、英語と日本語で確認する。

When:

- 文字サイズを200%に拡大し、画面の末尾へスクロールして「復習スケジュールに従う」を ON にする。

Then:

- 上限により11枚中10枚となる案内は、全文を省略せず画面内に表示する。
- 件数を含む開始操作は、全文を1行で画面内に表示し、利用できる。
- セッション概要の高さは画面の3分の1未満とし、末尾へスクロールすると最後の学習オプションが概要より上に見える。スイッチは ON になり、開始操作は引き続き画面内に表示する。

<a id="playwright-study-session-start-23"></a>

### PLAYWRIGHT-STUDY-SESSION-START-23 デスクトップの日本語件数を簡潔に1行で表示する

カテゴリ: `render`

区分: 正常系

Given:

- 日本語の1280×800の画面で、学習タグに一致する11枚を最大カード数10で絞っている。

When:

- 学習開始画面を開く。

Then:

- セッション概要の件数見出しは「10枚」を1行で表示し、読み上げ名は「10枚をこのセッションで学習」のままとする。
- 「10枚で開始」の操作は画面内に表示する。

<a id="playwright-study-session-start-24"></a>

### PLAYWRIGHT-STUDY-SESSION-START-24 閉じたタグ欄の下に学習オプションを表示し、開いても学習を始めない

カテゴリ: `interaction`

区分: 正常系

Given:

- 375×812の画面で、学習タグを1つ選択済みの Deck の学習開始画面を開いている。

When:

- 操作せずに画面を確認する。

Then:

- タグ欄は閉じており、選択中の件数「1 selected」を表示する。
- スクロールしなくても、カードのシャッフルと最大カード数の操作がセッション概要より上に見える。

When:

- キーボードでタグ欄にフォーカスし、Enter を押す。

Then:

- 選択済みのタグを含む選択肢を表示し、学習は開始しない。
