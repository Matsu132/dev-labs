# Go MCP clientのResourcesとResourceTemplatesの観測を別々に残す

Go SDKのClientSession.ResourcesとResourceTemplatesは別々の列挙入口。表のnullは未取得、空配列は取得済み0件。テンプレートを記録しても個々のURIの実在や読み取り成功は確認できない。

[合成の比較表](cases.json) は期待値資料であり、SDK・サーバー・ネットワークを起動していません。

[公式Go SDK資料](https://github.com/modelcontextprotocol/go-sdk/blob/main/docs/server.md)（2026-12-04確認）。
