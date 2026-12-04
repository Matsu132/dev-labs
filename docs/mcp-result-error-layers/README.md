# MCPのツールエラーとJSON-RPC応答エラーを見分ける

同じ[架空のツール要求](request.json)に対する3通りの保存応答を比べます。3つは別々の想定結果で、同じリクエストへの応答が連続して届いた記録ではありません。[MCP Toolsのエラー処理](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling)では、ツールの実行時エラーとJSON-RPCレベルのエラーを別の場所に表します。

| 保存応答 | 最初に見るフィールド | どこを確認するか |
| --- | --- | --- |
| [成功](success.json) | `result.structuredContent` | ツールの成功結果を[成功時のスキーマ](success-schema.json)と照合します。 |
| [ツールエラー](tool-error.json) | `result.isError: true` | JSON-RPCの応答は `result` を返しましたが、ツール処理は成功していません。例では表示プロファイルが使えないので、入力やツール側の前提を確認します。成功時の出力スキーマは適用しません。 |
| [JSON-RPCエラー](rpc-error.json) | トップレベルの `error` | `result` がないので、成功時スキーマやツールエラーとして扱いません。例は合成の内部エラーです。原因はこの保存応答だけでは分からず、JSON-RPCエラーの種類に応じて記録やサーバー側を調べます。 |

## 既存のCLIで比べる

[Result Contract Checkの手順](../../packages/mcp-result-contract-check/README.md)でビルドし、リポジトリ直下から[指定のNode.js](../../.nvmrc)で実行します。

```sh
node packages/mcp-result-contract-check/dist/src/cli.js --jsonrpc-result --expect-outcome success docs/mcp-result-error-layers/success-schema.json docs/mcp-result-error-layers/success.json
node packages/mcp-result-contract-check/dist/src/cli.js --jsonrpc-result --expect-outcome tool-error docs/mcp-result-error-layers/success-schema.json docs/mcp-result-error-layers/tool-error.json
node packages/mcp-result-contract-check/dist/src/cli.js --jsonrpc-result --expect-outcome tool-error docs/mcp-result-error-layers/success-schema.json docs/mcp-result-error-layers/rpc-error.json
node --test docs/mcp-result-error-layers/smoke.test.mjs
```

最初の2件は各想定に合うため **終了0**、所見なしです。2件目が **終了0** でも意味は「期待したツールエラーと合う」であり、ツールの実行成功ではありません。2件目を `success` として検査すると **終了1**、`UNEXPECTED_OUTCOME` です。3件目は単一ファイルのJSON-RPCモードでは **終了2**、標準エラーに `RPC_ERROR_RESPONSE` が出ます。これは読み取り不能なファイルという意味ではなく、この応答に検査できるツール結果がないことを示します。

CLIには保存応答を渡します。要求ファイルは比較用で、CLIが要求IDと応答IDを照合するわけではありません。この例のID一致はテストで別に確認しています。どの場合も、再実行してよいかは処理の副作用や、元の処理がどこまで進んだかに依存し、応答だけでは断定できません。この練習では実行、再送、外部接続を行いません。
