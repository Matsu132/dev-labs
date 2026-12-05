# Go ビルドのソース位置と `-trimpath`

同じ合成ソースを二つの一時ディレクトリにコピーしてビルドし、`runtime.Caller` が返す位置を比較します。標準ビルドと `-trimpath` ビルドの差を見ます。依存や CGO なしの一例であり、一般のビルド全体に対する再現性保証ではありません。

```sh
sh verify.sh
```

[Go 公式の再現可能ビルド解説](https://go.dev/blog/rebuild)
