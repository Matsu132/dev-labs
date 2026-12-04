# Nodeのワイルドカード公開から明示的な非公開サブパスを除外する

ワイルドカードで公開した範囲から、意図して非公開にするサブパスを `null` で除外します。物理ファイルはあっても外側の利用者の package specifier では読み込めないことを確認します。これはファイルアクセス制御ではなく、Node の公開名契約です。

リポジトリ直下から実行します。外部通信なし。

```sh
node --test docs/dec4-typescript-export-pattern-null/check.test.mjs
```

[一次資料](https://nodejs.org/api/packages.html#subpath-patterns)
