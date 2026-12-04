# Goのビルド対象をOS・CPU・タグの組み合わせで確かめる

[Goコマンドの仕様](https://pkg.go.dev/cmd/go#hdr-Build_constraints)では、`_GOOS_GOARCH.go` や `_GOOS.go` のサフィックスが暗黙条件となり、`//go:build` の明示条件と両方満たす必要があります。`_test` は末尾に付けてからOS・CPUを判定します。

この合成例では、明示タグ付きのLinux/AMD64ファイルとOS専用ファイル、CPU専用テストを比較します。

```sh
cd docs/dec4-go-build-files
sh verify.sh
```

| 選択 | 通常ファイル | テストファイル |
|---|---|---|
| Linux/AMD64 + demo | 共通、Linux/AMD64のdemo用 | AMD64用 |
| Linux/AMD64、タグなし | 共通 | AMD64用 |
| Windows/AMD64 + demo | 共通、Windows用 | AMD64用 |
| Linux/ARM64 + demo | 共通 | なし |

`go list` が選んだ一覧を検査します。対象OSでバイナリが動くことや、テストに合格することまでは確認しません。Go 1.23以降が必要です。
