# Cargo の既定テスト範囲とワークスペース全体を比べる

仮想ワークスペースのルートでは `default-members` で対象を限定できます。既定の実行、`--workspace`、`-p` を比較し、どの合成テストが実際に走るか確認します。依存・ネットワークは不要です。

```sh
sh verify.sh
```

[Cargo Book: default-members](https://doc.rust-lang.org/cargo/reference/workspaces.html#the-default-members-field)
