# ESMで同梱JSONを読むときの import 属性を確認する

JSONを JavaScript モジュールと区別するため、静的 import に `with { type: 'json' }` を付けます。属性なしは Node の起動時に失敗します。合成JSONを読むだけで、ビルド設定は変更しません。

リポジトリ直下から次の標準テストを実行します。依存・外部接続は不要です。

```sh
node --test docs/dec4-typescript-json-import-attributes/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/esm.html#import-attributes)
