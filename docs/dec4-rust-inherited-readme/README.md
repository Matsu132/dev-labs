# Cargo README の継承と参照起点

`shared` の `readme.workspace = true` と `local` の明示的な `readme` を `cargo metadata --no-deps --offline` で比較します。メンバー内の同名 README と混同しないよう、Cargo が報告するパスをマニフェストのディレクトリに対して正規化し、ワークスペース／メンバー内の期待パスと照合します。Python 3 は JSON のパースに使います。

```sh
sh verify.sh
```

[Cargo Book: workspace.package](https://doc.rust-lang.org/cargo/reference/workspaces.html#the-package-table)

Workspace fixture marker: ROOT-MARKER
