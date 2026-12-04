# Go MCPプロンプトの埋込みリソースURIを登録証明とみなさない

Go SDKのプロンプトのResourceContents.URIは出典を表す。SDKはそのURIが登録済みか検証しない。表の2件は同じようにインラインtextを持つが、別に保存した目録には片方しかない。目録にない事実は実サービスで未提供という証明ではない。

[合成の比較表](cases.json) は期待値資料であり、SDK・サーバー・ネットワークを起動していません。

[公式Go SDK資料](https://github.com/modelcontextprotocol/go-sdk/blob/main/docs/server.md)（2026-12-04確認）。
