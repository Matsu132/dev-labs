# Swift MCPクライアントで型付き戻り値と保存JSON-RPC応答を区別する

`readResource` の配列や `getPrompt` のタプルだけを保存すると、元のJSON-RPCの包絡を保存したとは言えない。

合成の応答包絡と対応するSwift APIの投影を2種類並べ、保持された内容・保存しなかった包絡を明示する。

Swiftの `readResource` の戻り値は `[Resource.Content]`、`getPrompt` は説明とメッセージのタプルです。要求との照合に必要なJSON-RPC idや、プロトコル層の受信状態を検証する仕事には、別に保存した応答包絡が要ります。表はどの段階で取得したデータかを明示し、型付き戻り値から存在しない包絡を再生成しません。

[合成対照表](cases.json) は静的な期待値資料です。実際にSDKやtransportは動かしていません。

[一次資料](https://github.com/modelcontextprotocol/swift-sdk/blob/main/Sources/MCP/Client/Client.swift)（2026-12-04確認）。
