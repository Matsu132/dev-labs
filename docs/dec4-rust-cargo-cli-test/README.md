# Cargo が作った CLI を統合テストから呼ぶ

手で `target/debug` を組み立てず、Cargo が渡す `CARGO_BIN_EXE_*` を使用します。合成バイナリの標準出力、標準エラーと終了コードを、別のターゲットディレクトリで検証します。外部クレートはありません。

```sh
cargotarget=$(mktemp -d)
trap 'rm -rf "$cargotarget"' EXIT
CARGO_TARGET_DIR="$cargotarget" cargo test --offline --locked --test cli
```

[Cargo Book: integration tests](https://doc.rust-lang.org/cargo/reference/cargo-targets.html#integration-tests)
