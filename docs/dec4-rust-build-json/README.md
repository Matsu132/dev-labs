# Cargo の CLI 成果物イベントとビルド結果を確認

正常な bin/lib と故意にコンパイルが失敗する合成 bin を `cargo build --offline --message-format=json` で比較します。正常な bin の成果物、lib の成果物、失敗の終端、未知の追加メッセージを区別します。テストでバイナリを実行せず、絶対パスや診断本文は表示しません。Python 3 が必要です。

```sh
sh verify.sh
```

[公式資料](https://doc.rust-lang.org/stable/cargo/reference/external-tools.html#json-messages)
