# Rust 合成テストの実行前一覧

`--list` は全登録ケース、`--ignored --list` は無視指定だけを表示します。ケース本体は意図的に panic するため、一覧が成功することは本体が起動していない証拠です。Rust 1.91.1 で検証。依存・ネットワークなし。

```sh
sh verify.sh
```

[The rustc book: Tests](https://doc.rust-lang.org/rustc/tests/index.html#cli-arguments)
