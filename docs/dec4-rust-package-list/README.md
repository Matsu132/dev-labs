# Cargo の梱包候補をローカルで確認

`cargo package --list --offline` が列挙する配布候補に、明示した README とソースは含まれ、ローカル専用の合成メモは含まれないことを確認します。Cargo が追加する Cargo.toml.orig は許可した手書きファイルとは別に扱います。公開やアーカイブ作成はしません。

```sh
sh verify.sh
```

[公式資料](https://doc.rust-lang.org/cargo/commands/cargo-package.html)
