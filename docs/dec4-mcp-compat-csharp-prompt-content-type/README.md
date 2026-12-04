# C# MCPで単純ChatMessageとEmbeddedResourceBlockのPromptMessageを使い分ける

C# SDKのガイドでは、単純なテキストや画像にChatMessageを、埋込みリソースなどプロトコル固有の型にはPromptMessageとEmbeddedResourceBlockを提示している。合成表はどちらでもroleを保持し、固有のブロックをテキストによるURI説明に置き換えない。

[合成の比較表](cases.json) は期待値資料で、SDK・サーバー・ネットワークは動かしていません。

[一次資料](https://github.com/modelcontextprotocol/csharp-sdk/blob/main/docs/concepts/prompts/prompts.md)（2026-12-04確認）。
