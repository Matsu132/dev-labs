# 失敗したネストテストを標準 Node の名前フィルタで再実行する

テストランナーの `--test-name-pattern` は正規表現を受け取ります。子名だけでは親を通過できないため、まず親を `--test-name-pattern=^palette$` で選び、不要な子を `--test-skip-pattern=^blue$` で除外します。フィルタ付き実行は全件合格の根拠にしません。

リポジトリ直下から合成サンプルを直接実行します。緑のケースだけが実行されます。

```sh
node --test '--test-name-pattern=^palette$' '--test-skip-pattern=^blue$' docs/dec4-typescript-test-filter-subtests/case.mjs
```

同じ選択をセルフテストで確認する場合:

```sh
node --test docs/dec4-typescript-test-filter-subtests/check.test.mjs
```

依存インストールや外部通信は不要です。

[Node.js 公式ドキュメント](https://nodejs.org/api/test.html#filtering-tests-by-name)
