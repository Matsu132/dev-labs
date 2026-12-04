# 有限の診断値から型とJSON Schema列挙を同じ定義で作る

固定の一つの診断値一覧から型と enum を得られます。例では一覧を一箇所変更したとき両方が変わることを検証します。JSON Schema 全体を検査するエンジンではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-single-source-diagnostic-enum/check.test.mjs
```

[一次資料](https://json-schema.org/understanding-json-schema/reference/enum)
