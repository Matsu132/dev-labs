# GoのExampleで出力の順序まで契約にするかを選ぶ

[GoのExamplesガイド](https://go.dev/blog/examples)と[testingパッケージの仕様](https://pkg.go.dev/testing#hdr-Examples)に沿った合成例です。通常の `Output:` は出力を順番どおりに比較します。`Unordered output:` は行の順番を拘束しません。出力コメントを書かなかった例は、コンパイルされますが実行されません。

| 例 | 何を確認するか |
|---|---|
| `Example_ordered` | 最初と最後という表示順を維持する |
| `Example_unordered` | 2種類の項目があることだけを確認する |
| `Example_compileOnly` | 実行しない構文例をコンパイル対象に残す |

```sh
cd docs/dec4-go-examples
sh verify.sh
```

この検査は期待した2件が実行され、コンパイル専用例が実行一覧にないことを、`go test -v` から確認します。順不同だからといって行の欠落や重複を許すわけではありません。Go 1.23以降、標準ライブラリだけを使用します。
