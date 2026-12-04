# Go サブテストの絞り込み

名前に `/` を含むと `-run` はその部分も区切りとして扱います。`verify.sh` は全ケース、空白を含む名前、各部分を明示して絞り込んだ `Region/North`を比較します。テスト用の小さな文字列のみを処理し、依存追加はありません。

```sh
sh verify.sh
```

[Go 公式: Using Subtests and Sub-benchmarks](https://go.dev/blog/subtests#running-specific-tests-or-benchmarks)
