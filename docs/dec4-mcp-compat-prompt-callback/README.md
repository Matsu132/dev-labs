# MCPプロンプトのコールバック引数をv2へ移行する

TypeScript SDK v2では変長の旧 `.prompt()` は廃止され、設定を明記する `registerPrompt` を使う。まず保存した登録の棚卸しを見て、**引数スキーマの宣言があるか**で実装を分ける。次の呼び出し表は通信や実行ログではなく、人が記録する静的な比較例。

| 宣言 | v1の位置 | v2の位置 | 移行時に見ること |
| --- | --- | --- | --- |
| スキーマなし | 1番目は追加コンテキスト | 1番目はコンテキスト | 1番目を入力オブジェクトとして読まない |
| `topic` を宣言したスキーマあり | 1番目は入力、2番目は追加コンテキスト | 1番目は入力、2番目はコンテキスト | スキーマを明示し、入力とコンテキストを別扱いにする |

[合成の比較表](cases.json)の2行は同じ `messages` 形式（役割とtextコンテンツ）を使う。v2では明示的なStandard Schema相当のオブジェクトを使うのが推奨され、旧raw shapeが一部の非推奨オーバーロードで受理されることと、同じまま推奨されることは別。ここでのJSONは説明用の表で、SDKの登録入力・JSON-RPC要求・実行可能なコードではない。

一次資料: [公式TypeScript SDKの登録移行ガイド](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/skills/mcp-typescript-sdk-upgrade-to-v2/references/server-registration.md)（2026-12-04確認）。
