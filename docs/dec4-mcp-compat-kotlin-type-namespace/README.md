# Kotlin MCP SDK 0.10.0で補完型とJSON補助の旧importを見つける

Kotlin SDK 0.10.0は0.9.0でERRORレベルの非推奨だった旧名前空間の互換エイリアスを削除した。`CompleteRequest` と旧 `McpJson` は `io.modelcontextprotocol.kotlin.sdk.types` 側の対応物へ移す。ここでの変更対象はimportであり、保存済み補完参照のtypeを変更する理由にはならない。

[合成の比較表](cases.json) は説明資料で、Gradle、SDK、サーバーは動かしません。

[公式Kotlin SDK資料](https://github.com/modelcontextprotocol/kotlin-sdk/releases/tag/0.10.0)（2026-12-04確認）。
