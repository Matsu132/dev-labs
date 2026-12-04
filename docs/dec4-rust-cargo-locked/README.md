# `--locked` と `--offline` の役割を分ける

合成クレートを一時ディレクトリにコピーします。`--locked` はロックファイルの新規作成や更新が必要だと失敗し、`--offline` はネットワークアクセスを禁止します。ロックなし、生成直後、パッケージ自身のバージョン変更後、明示的な生成後を比較します。実際のプロジェクトには適用しません。

```sh
sh verify.sh
```

[Cargo Book: cargo update](https://doc.rust-lang.org/cargo/commands/cargo-update.html)
