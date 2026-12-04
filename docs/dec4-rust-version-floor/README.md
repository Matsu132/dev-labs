# Cargo の rust-version の最小判定

Rust 1.91.1 を使い、合成クレートの `rust-version` が 1.91 の場合は `cargo check` が成功し、1.92 にすると拒否されることを一時コピーで確認します。自動取得や制約無視は使いません。この例は実プロジェクトの最低対応版保証ではありません。

```sh
sh verify.sh
```

[Cargo Rust version](https://doc.rust-lang.org/cargo/reference/rust-version.html)
