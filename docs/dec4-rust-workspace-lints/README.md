# Cargo ワークスペース lint は継承を宣言したメンバーに適用される

二つの合成ライブラリに同じ未使用 import を用意します。既定では警告になるケースと `[lints] workspace = true` で deny を継承して失敗するケースを `cargo check` で確認します。既存プロジェクトの設定は変えません。

```sh
sh verify.sh
```

[Cargo workspace.lints](https://doc.rust-lang.org/cargo/reference/workspaces.html#the-lints-table)
