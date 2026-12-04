# Go 1.25 が書き出す保存済みビルド情報

合成 CLI をビルドし、起動せず `go version -m -json` でビルド情報を読みます。Go 1.25.5、モジュールパス、ホストターゲットを確認し、別の期待値では一致しないことを確認します。Python 3 は JSON の読み込みに使います。

```sh
sh verify.sh
```

[公式資料](https://go.dev/doc/go1.25)
