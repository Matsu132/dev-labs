# Cargo の feature を要求した依存元を探す

`leaf` を直接使うルートと、`extra` つきで間接利用する `adapter` を用意します。`cargo tree -e features -i fixture-leaf` の逆ツリーで feature を要求した箇所を見て、単体テストでこの合成グラフにおける統合を確認します。外部クレートはありません。複数のターゲットや dev-dependency の複雑な解決は扱いません。

```sh
sh verify.sh
```

[Cargo Book: cargo tree](https://doc.rust-lang.org/cargo/commands/cargo-tree.html)
