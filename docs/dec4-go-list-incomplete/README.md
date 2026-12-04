# Go の保存一覧が不完全かを判定する

`go list -e -json` は解析に失敗したパッケージも出力できます。合成ディレクトリの言語設定に依存しない JSON フィールドを検証します。Python 3 を使う理由は JSON オブジェクト列を構造として読むためです。

```sh
sh verify.sh
```

[Go 公式: go list](https://pkg.go.dev/cmd/go#hdr-List_packages_or_modules)
