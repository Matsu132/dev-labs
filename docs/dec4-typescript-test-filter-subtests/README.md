# 失敗したネストテストを標準 Node の名前フィルタで再実行する

テストランナーの `--test-name-pattern` は正規表現を受け取ります。子名だけでは親を通過できないため、まず親を `--test-name-pattern=^palette# 失敗したネストテストを標準 Node の名前フィルタで再実行する

テストランナーの `--test-name-pattern` は正規表現を受け取ります。 で選び、その内部から不要な子を `--test-skip-pattern=^blue# 失敗したネストテストを標準 Node の名前フィルタで再実行する

テストランナーの `--test-name-pattern` は正規表現を受け取ります。 で除外します。フィルタ付き実行は全件合格の根拠にしません。

リポジトリ直下から実行する合成テストです。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-test-filter-subtests/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/test.html#filtering-tests-by-name)
