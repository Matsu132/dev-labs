# TypeScript SDK v2で保存MCP JSON用スキーマとSDK型のimportを分ける

SDK型とZodの実行時スキーマを同じ場所から導入する旧前提があると、保存資料用の検証入口を移す際に迷う。

生のprompts/get・resources/readの保存データを扱う場合と、SDKが返した型を扱う場合を用途別に対照する。旧types.js、新core、client/serverの担当を表で区別する。

保存JSONをSDKの型へのキャストだけで検証済みにしないでください。ワイヤー用の値スキーマは `@modelcontextprotocol/core`、公開TypeScript型は利用する `client` または `server` から読みます。古い `@modelcontextprotocol/sdk/types.js` をなくすときは、型importと実際に処理するスキーマ値を同じ差分だと思わず分けて確認します。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/advanced/wire-schemas.md)（2026-12-04確認）。
