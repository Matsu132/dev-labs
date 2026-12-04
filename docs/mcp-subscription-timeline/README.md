# MCP購読の「要求・許可・観測」を時系列で読む

同じ合成購読で、要求を送ったこと、サーバーが許可したこと、実際に配信を観測したことを分けて読みます。[MCP 2026-07-28の購読仕様](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions)では、サーバーはその購読の通知より先に確認通知を送り、受け入れたフィルターを伝えます。

## 時系列

1. **要求前の前提。** 合成サーバーはツール一覧とリソース一覧の変更通知をサポートすると宣言します（`capabilities`）。サポート宣言だけでは、特定の購読への許可は分かりません。
2. **要求。** クライアントは購読 ID 7 で両方の変更通知を要求します（`requested`）。以降の3例で内容は同じです。
3. **確認。** `rows[0]` の確認通知が先に届きます。確認で返った許可フィルターを `honored` に正規化します。許可は要求より狭くてもよく、要求したことだけで許可済みとは言えません。
4. **観測。** `rows[1]` 以降に実際に観測したイベントを記録します。同じ購読IDで、要求にも許可にも含まれるイベントかを点検します。

## 同じ要求の3例

| フィクスチャ | 確認で許可された内容 | 保存された配信 | 終了コードと所見 |
| --- | --- | --- | --- |
| [正常](full.json) | ツール一覧とリソース一覧 | 両方 | **0**、所見なし |
| [狭い許可](narrow.json) | ツール一覧のみ | ツール一覧のみ | **0**、`REQUEST_NOT_GRANTED`。要求の一部が許可されなかったという所見で、配信違反ではありません。 |
| [許可外配信](outside-grant.json) | ツール一覧のみ | 両方 | **1**、`REQUEST_NOT_GRANTED` に加え、`rows[2]` の `EVENT_NOT_HONORED`。 |

[既存チェックのセットアップ](../../packages/mcp-subscription-contract-check/README.md)でビルドし、リポジトリ直下から[指定のNode.js](../../.nvmrc)で実行します。

```sh
node packages/mcp-subscription-contract-check/dist/src/combined-cli.js docs/mcp-subscription-timeline/full.json
node packages/mcp-subscription-contract-check/dist/src/combined-cli.js docs/mcp-subscription-timeline/narrow.json
node packages/mcp-subscription-contract-check/dist/src/combined-cli.js docs/mcp-subscription-timeline/outside-grant.json
node --test docs/mcp-subscription-timeline/smoke.test.mjs
```

出力の `row` は0始まりです。 `null` は特定の配信行ではなく、要求と許可の差についての所見です。CLIは1件の購読の正規化した合成JSONを確認するだけで、購読の開始、再送、通信やサーバー上の動作確認はしません。

## 読み上げ用の要約

「まず二種類の通知をお願いします。次に、サーバーから何を許可したかの返事が来ます。両方を許可して両方を送れば、この例では正常です。一種類だけ許可して、その一種類だけ送るなら、もう一種類の要求は通っていませんが、配信ルールは守っています。一種類だけ許可したのに二種類を送ると、後から来たリソース一覧の通知は許可外です。」
