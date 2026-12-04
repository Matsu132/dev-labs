# Go の要求バージョンを手元ツールチェーンと照合する

Go 1.25.5 のローカルツールチェーンで、同じ版を要求するモジュールと 1.26.0 を要求するモジュールを比較します。`GOTOOLCHAIN=local`、プロキシ無効を指定し、ダウンロードしません。Go 1.26.0 以上で実行すると本例が意図する不一致は発生しないので、意図したツールチェーンを `GO_BIN` で指定します。

```sh
GO_BIN=/path/to/go1.25.5/bin/go sh verify.sh
```

[Go 公式: Go toolchains](https://go.dev/doc/toolchain)
