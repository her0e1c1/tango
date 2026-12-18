E2E は変更ファイル種別によらず実行し、PR・push は Markdown 以外のファイルが変わったときにビルド・単体テスト・Integration・Storybook・全コードチェックを実行する。
対象を列挙せず、依存（`version` 以外の `package.json`・`package-lock.json`）、`firestore.rules`・`firebase.indexes.json`・`firebase.json`、ワークフロー、CSS、ツール設定を含める。Markdown だけの変更のコードチェックは Markdown・テスト仕様参照だけとする。
手動と PR・push 以外はフルチェック、Dependency Review は全 PR で実行し、最終 Test は E2E・変更判定・必要なチェックの成功を要求して失敗・キャンセル・想定外のスキップを拒否する。
