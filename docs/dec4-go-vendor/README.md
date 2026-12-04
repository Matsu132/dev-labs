# Go の vendor 目録は `go.mod` と同期する

一時ディレクトリ内の合成モジュールで `go mod vendor` を実行します。同梱された依存のみでテストできること、`go.mod` が変更されると目録が不整合になること、目録の再生成で復旧することを確認します。ローカルの `replace` はこの合成例だけのものです。配布手順ではありません。

```sh
sh verify.sh
```

[Go Modules Reference: go mod vendor](https://go.dev/ref/mod#go-mod-vendor)
