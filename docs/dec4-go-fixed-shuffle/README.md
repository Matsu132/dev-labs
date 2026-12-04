# Go のシャッフル順を seed で再実行

同じ Go ツールチェーンとテスト一覧で `-shuffle=123 -count=1` の実行順が一致することを確認します。`-shuffle=on` 実行時に表示された seed を指定すると、それを使ってローカルで再実行できます。並列実行や異なるツールチェーンの順序は保証しません。

```sh
sh verify.sh
```

[Go 公式: Testing flags](https://pkg.go.dev/cmd/go#hdr-Testing_flags)
