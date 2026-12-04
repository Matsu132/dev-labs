# Webhook受信箱の状態と購読解除を別々に記録する

保存した受信箱が見つからない、または一時的に届かない場合でも、MCPサーバー側の購読まで消えたとは限りません。受信箱の結果を購読の結果と混ぜると、解除に必要な記録を失うことがあります。

[@mcp-use/inspector 20.4.1のリリースノート](https://github.com/mcp-use/mcp-use/releases/tag/%40mcp-use%2Finspector%4020.4.1)（2026-12-03 UTC）は、受信箱にエラーがあっても保存した購読を残し、解除時にサーバーが購読の不存在を明示した場合には行を消す変更を説明しています。ほかのクライアントの挙動や、すべてのHTTP 404の意味を定めたものではありません。

[合成ケース](cases.json) では `inbox` と `unsubscribe` が別の観測です。受信箱が見つからない場合と一時的に届かない場合は、それぞれ `missing` と `unreachable` です。購読解除の成功 (`confirmed`) またはサーバーによる購読不存在の明示 (`server-absent`) が記録された場合だけ、一覧から外せると判定します。解除に失敗した場合や結果が不明な場合は行を残します。受信箱のHTTP 404は `server-absent` に当たりません。

```sh
node --test docs/dec5-webhook-subscription-restore-evidence/check.test.mjs
```

この例は合成JSONを読むだけです。受信箱やWebhookを作らず、解除リクエストを送らず、実データを変更しません。
