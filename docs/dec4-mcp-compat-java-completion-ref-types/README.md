# Java MCP SDKの補完参照でコンストラクタとtypeの保存表現を分ける

Java SDK 2.0の `PromptReference` は `ref/prompt` を採用し、カスタム識別子は保持しない。`ResourceReference` の推奨入口はURIのみを受け取るが、JSONでは型が `ref/resource` のまま。古い二引数コンストラクタの非推奨と、保存データからtypeを削除することは異なる。

[合成対照表](cases.json) は資料用で、Java SDKを起動して得た観測ログではありません。

[公式Java SDK 2.0移行ガイド](https://github.com/modelcontextprotocol/java-sdk/blob/main/MIGRATION-2.0.md)（2026-12-04確認）。
