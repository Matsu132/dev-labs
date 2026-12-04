# Rust文書例の実行・コンパイルのみ・失敗例を切り分ける

[Rustdocの文書テスト仕様](https://doc.rust-lang.org/rustdoc/write-documentation/documentation-tests.html)に沿った、外部依存のない合成です。`no_run` はコンパイルだけ、`ignore` は通常の文書テスト対象から除外、`compile_fail` はコンパイル失敗を期待します。実行を避けたいだけなら、書式の検証まで失う `ignore` と区別します。

```sh
cd docs/dec4-rust-doc-modes
sh verify.sh
```

| 例 | 通常の検証 |
|---|---|
| 普通のRust例 | コンパイルと実行 |
| `no_run` | コンパイルするが実行しない |
| `compile_fail` | コンパイルに失敗すること |
| `ignore` | スキップ |

`no_run` の合成例は実行されると失敗するため、通常の検査が実行していないこと自体も見分けられます。`compile_fail` は失敗することを示すだけで、どの診断が出るかまでは固定しません。Rustdocの実行だけを使い、Cargoや外部ライブラリは使用しません。
