# 保存された Go テスト結果をイベントとして読む

`go test -json` の `Output` テキストは結果ではありません。`Test` のある終端イベントから合成ケースの pass/skip を判断し、`Test` のないパッケージ終端と分けます。Python 3 で Go が出す JSON Lines を読み、任意のログ文字列は判定に使いません。

```sh
sh verify.sh
```

[Go test2json](https://pkg.go.dev/cmd/test2json)
