# prompts/getの結果とJSON-RPCエラーを読み分ける

MCP 2026-07-28のプロンプト仕様は、未知の名前や必須引数不足に `-32602`、内部側の失敗に `-32603` を推奨する。同じ `-32602` だけでは、名前と引数のどちらが原因か判断できない。成功時の `result.messages` と失敗時の最上位 `error` を混ぜない。

[cases.json](cases.json) の4件は、どの種類を想定したかを応答外の `scenario` に置く。これはテスト作者によるラベルであり、受信側がエラーメッセージから確実に分類できるという意味ではない。エラーを空の `messages` に置き換えず、失敗として残す。実呼び出しや自動再試行はない。

[一次資料](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts#error-handling)（2026-12-04確認）。
