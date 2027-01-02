# UI Story仕様書

コンポーネント単位のStoryで再現する入力・表示状態と、期待するUIをまとめる。Shared・Entities・Features・Pagesの表示部品を対象とし、既存のStoryファイルごとに仕様書を置く。

仕様書は `docs/ui/<group>/` に配置し、`shared`・`entities`・`features`・`pages` に分ける。索引と共通前提はこのREADMEにまとめる。

## 読み方と境界

各仕様書の表は、Storyのnamed export、入力・表示条件、期待する表示・操作の対応を示す。Story側の入力補助や公開callbackまでを含むが、実際の認証・保存・ルート遷移の成功は保証しない。

レスポンシブとダークモードも、各UIのStory表に個別の行として記述する。画面寸法はCSSピクセルの幅×高さを表す。各行のnamed exportをStoryに実装している。既存のMobile・Darkなどで同じ条件を表せる場合は、その行を更新して重複を避ける。

ここはStoryの表示仕様であり、テストの検証済み一覧ではない。表の期待結果が既存のplayですべて自動検証されていることを意味しない。表示準備のためにダイアログを開くだけのplayも、動作検証済みとは数えない。

画面単位の操作や、保存・認証・独立したUI間の連携の検証契約は、[Playwright結合テストの規約](../test/integration/playwright/AGENTS.md)に従って検証する。Storyは表示例とドキュメントに使う。

仕様にはDOM構造、CSSクラス、内部関数、mockの呼出回数を固定せず、見た目・入力値・操作可否・読み上げ名・フォーカス・公開callbackの通知を書く。既存Storyにない状態は、この一覧で網羅済みとはみなさない。

## 共通表示条件

[Storybookの共通設定](../../.storybook/preview.ts)とアプリのCSS・翻訳を使う。既定は英語・明るいテーマで、日本語、暗いテーマ、viewportの指定は各Storyに従う。「モバイル」の幅は一律ではなく、該当Storyの設定を参照する。

フォーム値、エラー、選択状態、スロット、callbackの通知先はStory側で用意する。日時や記憶状態は既存Storyの固定値・判定時刻を使い、現在の実データで補完しない。表の操作が状態を更新する例では、Storyの入力補助も含めて再現する。処理中・認証状態・通知種別などの比較はControlsで該当propsを切り替える。本文量と学習済み状態はキャンバス内のチェックボックスでも切り替えられる。

## 端末別の画面確認

`Integration/Screens` で端末と向きを選び、画面を開く。各グループは同じサンプルデータを使う。画面が表示領域より大きい場合は、Storybookのキャンバスをスクロールする。

| 端末 | 標準 | 回転後 |
| --- | --- | --- |
| Compact | 320×568 | 568×320 |
| Phone | 375×812 | 812×375 |
| Tablet | 768×1024 | 1024×768 |
| Desktop | 1280×800 | 800×1280 |

| 確認対象 | Story |
| --- | --- |
| デッキ | Deck List、Deck Create、Deck Edit、Deck Import、Deck View |
| カード | Card List、Card Create、Card Edit、Card View |
| 学習 | Study Start、Study Session、Study Answer、Study Completion、Study History |
| アカウントと設定 | Account、Account Linked、Settings |
| 起動・認証・エラー | Startup、Authenticating、Authentication Error、Application Error、Not Found |

`Catalog/Responsive Preview` の `Screen /` から画面を選ぶと、同じ画面を4サイズで比較できる。Rotateで縦横を切り替え、言語、テーマ、文字サイズを変えて、長い見出しやタグが操作に重ならないこと、スクロールで末尾の操作まで届くことを確認する。

アプリのルートと画面を使い、外部との通信や保存はPlaywright結合テストと共通の代替処理に切り替える。学習記録はサンプルがある期間を指定する。起動中のStartupはアプリと同様にブラウザーの言語に従う。保存した言語を読み込む前の起動エラーは英語で表示し、言語の確定後は認証エラーを含めて現在の言語で案内する。

## 一覧

### Shared

| 仕様書 | Storybook上の分類 |
| --- | --- |
| [Button](./shared/button.md) | `Shared/Forms/Button` |
| [Input](./shared/input.md) | `Shared/Forms/Input` |
| [Select](./shared/select.md) | `Shared/Forms/Select` |
| [Textarea](./shared/textarea.md) | `Shared/Forms/Textarea` |
| [Switch](./shared/switch.md) | `Shared/Forms/Switch` |
| [Slider](./shared/slider.md) | `Shared/Forms/Slider` |
| [Tag](./shared/tag.md) | `Shared/Forms/Tag` |
| [Upload](./shared/upload.md) | `Shared/Forms/Upload` |
| [SettingsSection / SettingsRow](./shared/settings-section.md) | `Shared/Forms/SettingsSection` |
| [Code](./shared/code.md) | `Shared/Content/Code` |
| [MathContent](./shared/math.md) | `Shared/Content/Math` |
| [Style](./shared/style.md) | `Shared/Content/Style` |
| [Title](./shared/title.md) | `Shared/Content/Title` |
| [Description](./shared/description.md) | `Shared/Content/Description` |
| [TagLabel](./shared/tag-label.md) | `Shared/Content/TagLabel` |
| [RemovableTag](./shared/removable-tag.md) | `Shared/Content/RemovableTag` |
| [Main](./shared/main.md) | `Shared/Layout/Main` |
| [Outer](./shared/outer.md) | `Shared/Layout/Outer` |
| [Header](./shared/header.md) | `Shared/Layout/Header` |
| [Layout](./shared/layout.md) | `Shared/Layout/Layout` |
| [FullScreen](./shared/full-screen.md) | `Shared/Layout/FullScreen` |
| [Logo](./shared/logo.md) | `Shared/Content/Logo` |
| [Overlay](./shared/overlay.md) | `Shared/Feedback/Overlay` |
| [ActionsMenu](./shared/actions-menu.md) | `Shared/Navigation/ActionsMenu` |
| [DestructiveActionDialog](./shared/destructive-action-dialog.md) | `Shared/Feedback/DestructiveActionDialog` |
| [NavigationGuardDialog](./shared/navigation-guard-dialog.md) | `Shared/Router/NavigationGuardDialog` |
| [RouteFeedback](./shared/route-feedback.md) | `Shared/Feedback/RouteFeedback` |
| [ToastViewport](./shared/toast.md) | `Shared/Feedback/Toast` |

### Entities

| 仕様書 | Storybook上の分類 |
| --- | --- |
| [FrontText](./entities/front-text.md) | `Entities/Card/FrontText` |
| [BackText](./entities/back-text.md) | `Entities/Card/BackText` |
| [CardView](./entities/card-view.md) | `Entities/Card/CardView` |

### Features

| 仕様書 | Storybook上の分類 |
| --- | --- |
| [DeckFilterForm](./features/deck-filter-form.md) | `Features/Deck Filter/DeckFilterForm` |
| [DeckForm](./features/deck-form.md) | `Features/Deck Form/DeckForm` |
| [CardFields](./features/card-fields.md) | `Features/Card Form/CardFields` |
| [CardFormHeader](./features/card-form-header.md) | `Features/Card Form/CardFormHeader` |
| [DeckDeletionDialog](./features/deck-deletion-dialog.md) | `Features/Deck Deletion/DeckDeletionDialog` |
| [CardOverlay](./features/card-overlay.md) | `Features/Card Player/CardOverlay` |
| [Controller](./features/controller.md) | `Features/Card Player/Controller` |
| [SwipeButtonList](./features/swipe-button-list.md) | `Features/Card Player/SwipeButtonList` |
| [StudyHelpDialog](./features/study-help-dialog.md) | `Features/Card Player/StudyHelpDialog` |
| [CardPlayer](./features/card-player.md) | `Features/Card Player/CardPlayer` |

### Pages

| 仕様書 | Storybook上の分類 |
| --- | --- |
| [Card](./pages/card.md) | `Pages/Card List/Card` |
| [CardActionsMenu](./pages/card-actions-menu.md) | `Pages/Card List/CardActionsMenu` |
| [CardAnswerPreview](./pages/card-answer-preview.md) | `Pages/Card List/CardAnswerPreview` |
| [CardList](./pages/card-list.md) | `Pages/Card List/CardList` |
| [DeckListCard](./pages/deck-list-card.md) | `Pages/Deck List/DeckListCard` |
| [DeckActionsMenu](./pages/deck-actions-menu.md) | `Pages/Deck List/DeckActionsMenu` |
| [DeckList](./pages/deck-list.md) | `Pages/Deck List/DeckList` |
| [CardCreator](./pages/card-creator.md) | `Pages/Card Create/CardCreator` |
| [CardEditor](./pages/card-editor.md) | `Pages/Card Edit/CardEditor` |
| [SettingsForm](./pages/settings-form.md) | `Pages/Settings/SettingsForm` |
| [DeckImportView](./pages/deck-import-view.md) | `Pages/Deck Import/DeckImportView` |
| [AccountView](./pages/account-view.md) | `Pages/Account/AccountView` |
| [MemoryState](./pages/memory-state.md) | `Pages/CardView/MemoryState` |
| [StudyCompletion](./pages/study-completion.md) | `Pages/Study Session/StudyCompletion` |
| [StudySaveControls](./pages/study-save-controls.md) | `Pages/Study Session/StudySaveControls` |
| [StudySessionStart](./pages/study-session-start.md) | `Pages/Study Session Start/StudySessionStart` |
| [StudyHistorySummary](./pages/study-history-summary.md) | `Pages/Study History/Summary` |
| [StudyHistoryTable](./pages/study-history-table.md) | `Pages/Study History/Daily table` |
| [RecentStudySessions](./pages/recent-study-sessions.md) | `Pages/Study History/Recent sessions` |
| [StudyHistoryPeriodPicker](./pages/study-history-period-picker.md) | `Pages/Study History/Period picker` |

## 確認方法

`npm run storybook` で起動し、各仕様書の分類とStory名から対象を開く。指定したテーマ・画面幅・言語と、表示準備の操作後の状態を確認する。

Markdownの形式は `npm run lint:markdown` で確認する。操作の自動検証は `npm run test:playwright` と結合テスト仕様で確認する。全Storyの描画・playのエラー、コンソールエラー、axeによるアクセシビリティ違反、画面の横はみ出しは、`npm run test:storybook` が各Storyの指定viewportで自動確認する。この確認の成功だけで、ここに記載した表示や操作が検証済みになったとは扱わない。
