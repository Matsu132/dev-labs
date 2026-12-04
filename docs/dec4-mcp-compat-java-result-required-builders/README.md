# Java MCP SDK 2.0の必須項目先行builderでプロンプトとリソースの結果を移行する

Java SDK 2.0は、必須値を `builder(...)` の先頭で指定する入口を整備した。`PromptMessage` はroleとcontent、`GetPromptResult` はmessages、`ReadResourceResult` はcontentsを入口に渡す。任意の説明は必須化されない。旧引数なしbuilderが存在した型では、非推奨と削除を取り違えない。

[合成対照表](cases.json) は資料用で、Java SDKを起動して得た観測ログではありません。

[公式Java SDK 2.0移行ガイド](https://github.com/modelcontextprotocol/java-sdk/blob/main/MIGRATION-2.0.md)（2026-12-04確認）。
