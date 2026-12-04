# Java MCP SDK 2.0で未指定のprompt argumentsを空リストと区別する

Java SDK 1.xは未指定の `Prompt.arguments` を空リストに置き換えていたが、2.0は `null` を保持する。保存された合成JSONで `arguments` のない行と `arguments: []` の行を区別し、利用側の空判定より先にnull判定をする。null自体が不正なプロンプトであることは意味しない。

[合成対照表](cases.json) は資料用で、Java SDKを起動して得た観測ログではありません。

[公式Java SDK 2.0移行ガイド](https://github.com/modelcontextprotocol/java-sdk/blob/main/MIGRATION-2.0.md)（2026-12-04確認）。
