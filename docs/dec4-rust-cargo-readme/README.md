# Cargoで指定したREADMEと配布ファイル一覧を見比べる

[Cargoのreadmeフィールド仕様](https://doc.rust-lang.org/cargo/reference/manifest.html#the-readme-field)は、文字列による明示パス、`true` による `README.md`、`false` による抑止、未指定時の自動検出を区別しています。[cargo packageの資料](https://doc.rust-lang.org/cargo/commands/cargo-package.html)では、パッケージに含まれるファイルの一覧と実際のパッケージ操作も別に説明されています。

[合成スナップショット](cases.json)は、設定の意図・確認済み Cargo メタデータ・保存済み配布一覧の3つを別にしています。自動検出には実際に確認した候補だけを使い、保存した選択がないときにはファイル名から推測しません。`false` は配布一覧から同名ファイルが必ず消える、という意味ではありません。この練習ではマニフェストを評価せず、インデックスへ送信もしません。

```sh
node --test docs/dec4-rust-cargo-readme/verify.test.mjs
```

テストでは、明示指定と配布ファイルの一致、`true`、確認済み自動検出、無効な指定、欠落、証拠不足を区別します。これはこの合成フォーマットで考え方を確かめる例であり、Cargo全体のファイル選択を再実装するものではありません。
