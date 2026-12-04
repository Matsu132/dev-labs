# Cargo の宣言とターゲットごとの依存解決を比較

移動しない一時コピー内で、Linux または Windows 用の合成 path 依存を宣言します。`cargo metadata --filter-platform` を2回実行し、`resolve` の辺は変わるが `packages` に保持される宣言は両方同じことを確認します。コンパイルや追加ターゲットの取得はありません。Python 3 は Cargo の JSON の検証のために使います。

```sh
sh verify.sh
```

[Cargo metadata](https://doc.rust-lang.org/cargo/commands/cargo-metadata.html)
