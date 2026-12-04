# Java MCP SDK 2.0で補完のtotalとhasMoreの省略を明示値と区別する

Java SDK 2.0の `CompleteCompletion` は `total` と `hasMore` がnullならJSONに出さない。保存JSONからの `total` の欠落は0、`hasMore` の欠落はfalseと同義ではない。表の「比較期待」は値が提供されたかどうかを明示する。実際に続きがあるかは推測しない。

[合成対照表](cases.json) は資料用で、Java SDKを起動して得た観測ログではありません。

[公式Java SDK 2.0移行ガイド](https://github.com/modelcontextprotocol/java-sdk/blob/main/MIGRATION-2.0.md)（2026-12-04確認）。
