# Go テストの他パッケージ実行をカバレッジに含める

`consumer` のテストはローカルの `helper` を実際に呼び出します。既定と `-coverpkg=./...` のプロファイルを比較し、既定では helper の行がなく、拡張版には実行済み helper が出ることを検証します。判定は合成データの行に限り、カバレッジ閾値は設定しません。

```sh
sh verify.sh
```

[Go 公式: Testing flags](https://pkg.go.dev/cmd/go#hdr-Testing_flags)
