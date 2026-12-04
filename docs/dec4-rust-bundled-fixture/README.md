# 作業ディレクトリに依存しない Rust の同梱 MCP fixture

小さな合成カタログだけを `include_bytes!` でコンパイル時に同梱します。実行時の2つの作業ディレクトリのうち、片方の同名データが違っても、末尾改行を含む同梱バイトが変わらないことを確認します。

```sh
sh verify.sh
```

[Rust include_bytes](https://doc.rust-lang.org/std/macro.include_bytes.html)
