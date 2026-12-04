# Python MCP SDK v2で保存フィクスチャ用mcp-typesと実SDKの依存を選び分ける

型だけが必要な保存検査でもフルSDKを前提にしたり、フルSDKでmcp-typesを独立固定して競合させたりしやすい。

保存リソース・プロンプトJSONの型処理のみ、SDKを使うクライアント、両方の版を別に固定しようとする構成を、依存名とimportの組で比較する。

保存したワイヤー形だけを扱う用途なら直接依存は `mcp-types`、importは `mcp_types`。フルSDKに依存する場合は公開再エクスポートの `mcp.types` を維持し、SDKが厳密に揃えている `mcp-types` を別に固定しません。表は選択の説明で、実環境の依存解決を行いません。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
