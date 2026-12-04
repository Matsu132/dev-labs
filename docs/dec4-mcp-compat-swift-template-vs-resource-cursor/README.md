# Swift MCPの固定リソースとテンプレート一覧で続きのカーソルを分ける

両方のAPIがnextCursorを返すため、単一の欄で上書きすると別の一覧の続きと混ざる。

保存する固定リソース・テンプレートのページ状態を合成し、使用元メソッドとカーソルなしを独立して記録する。

`listResources` のカーソルを次の `listResourceTemplates` に持ち込まず、一覧の種類ごとに保存します。合成例では固定一覧にだけ続きがあり、テンプレートの `nil` を固定一覧の終端に流用しません。サーバーごとのカーソル値の意味は解釈しません。

[合成対照表](cases.json) は静的な期待値資料です。実際にSDKやtransportは動かしていません。

[一次資料](https://github.com/modelcontextprotocol/swift-sdk/blob/main/Sources/MCP/Client/Client.swift)（2026-12-04確認）。
