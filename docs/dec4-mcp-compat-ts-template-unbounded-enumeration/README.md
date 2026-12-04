# TypeScript SDKのResourceTemplateで列挙なしと0件を区別する

`list: undefined` を「列挙して0件」と記録すると、URIで読めるリソースを未提供扱いしやすい。

明示的に列挙関数なし、列挙あり0件、列挙あり1件の合成表を、テンプレート宣言とは別の列で比較する。

SDK型では `list` キー自体が必要でも、値を `undefined` にできます。JSONの `null` はそのキーをJSONに書く指示ではなく、「列挙結果を持たない」というこの対照表の印です。`[]` は呼び出して0件だったときの記録です。どちらからも、テンプレートに合うURIが読み取れるかを判断しません。

[合成対照表](cases.json) は期待値資料です。#838はGoの2つの一覧。#948はテンプレートのMIME。本件はTypeScript SDKの列挙フック有無。

[一次資料](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/servers/resources.md)（2026-12-04確認）。
