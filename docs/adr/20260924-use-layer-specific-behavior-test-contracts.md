公開境界の振る舞いを docs/test に Given / When / Then で記述し、E2E・Firestore 結合・Playwright 結合・専用単体仕様を Test ID で実装と結ぶ。専用仕様のない単体・結合テストは Playwright 結合か E2E の仕様を参照する。Storybook は表示例とドキュメントに使い、Test ID を付けない。
E2E は仕様と同名ファイルを一対一にし、手順・前提は AGENTS.md、ケース一覧は各仕様書に置く。実装対応表、内部構造・カバレッジだけに基づくケース、E2E・integration の索引 README は作らない。
仕様書はテストのタイトル・phase 説明・metadata から生成し、[TODO]・skip・空のテストを残さない。lint:test-specs は生成内容との一致と metadata・ID 参照を検査する。その合格や ID の存在を検証済みの証拠にしない。
