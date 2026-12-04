# MCPの「進捗100%」と「成功応答」を分けて読む

ここでは、架空のツール要求1件の保存記録を比較します。[MCP 2026-07-28の進捗仕様](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/progress)が定める進捗通知は任意です。進捗が100%に見えても、要求に対応する最終応答や、その内容の正しさは証明できません。

1. [進捗のみの記録](progress-only.json)：同じトークンで50、100と進捗を観測しました。進捗の順序・相関は検査できますが、最終応答は記録されていません。失敗だったとも断定しません。
2. [完了付き記録](with-completion.json)：先ほどと同じ進捗の後に、[成功応答](success-response.json)を観測したことを表す正規化済みの `complete` 行が加わります。この行だけでは成功かエラーかは分かりません。保存した応答のIDを要求IDと照合し、応答本体を[出力用スキーマ](output-schema.json)で確認します。

## 既存CLIで確かめる

リポジトリ直下で[指定のNode.js](../../.nvmrc)を使います。進捗チェッカーはビルド不要です。結果チェッカーのCLIがなければ[既存手順](../../packages/mcp-result-contract-check/README.md)でビルドします。

```sh
node packages/mcp-progress-contract-check/index.mjs docs/mcp-progress-vs-result/progress-only.json
node packages/mcp-progress-contract-check/index.mjs docs/mcp-progress-vs-result/with-completion.json
node packages/mcp-result-contract-check/dist/src/cli.js --jsonrpc-result --expect-outcome success docs/mcp-progress-vs-result/output-schema.json docs/mcp-progress-vs-result/success-response.json
node --test docs/mcp-progress-vs-result/smoke.test.mjs
```

- 進捗CLIは **どちらも終了0**。トークンと順序の所見がないという意味で、記録が途中で終わること自体はエラーにしません。1件目に結果CLIを実行しないのは、不合格なのではなく応答ファイルが存在しないためです。
- 結果CLIは2件目の保存応答に対して **終了0**。成功として記録された結果に真偽値の `ok` があり、この出力契約に合っています。結果CLIだけでは元の要求IDとの照合を行いません。この例では同じIDであることをスモークテストが別に確かめます。
- どの検査も実行成功を再現するものではありません。保存された合成データの範囲だけを確認し、実サーバーへの接続や再送はしません。
