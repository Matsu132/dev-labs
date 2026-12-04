# Cargo build script が監視するファイルを限定する

一時コピーにある合成入力だけを `cargo:rerun-if-changed` で宣言します。無関係な合成テキストを変更しても生成結果は変わらず、監視入力を変更すると生成結果が変わることを生成回数を併記する小さな CLI の標準出力で確認します。Python 3 で実行直後より新しい mtime を明示し、時刻粒度をまたぐための待ち時間は不要です。ビルドスクリプトは外部プロセスを呼びません。

```sh
sh verify.sh
```

[Cargo rerun-if-changed](https://doc.rust-lang.org/cargo/reference/build-scripts.html#rerun-if-changed)
