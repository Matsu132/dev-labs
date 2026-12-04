# MCP stdioの応答と実行ログを分けて確認する

保存した合成トランスクリプトだけで、JSON-RPC応答が壊れているのか、通常のログが `stdout` に混ざったのかを調べます。[MCPのstdio仕様](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio)では、サーバーは `stdin` からJSON-RPCを受け取り、`stdout` にMCPメッセージだけを出します。実行ログには `stderr` を使えます。 `stderr` に出たというだけでは実行失敗とは限りません。

## 同じ応答で3例を比べる

| 保存例 | 要求と応答の間 | 既存チェックの結果 |
| --- | --- | --- |
| [応答だけ](response-only.json) | メモなし。 `stdout` は応答だけ | 終了 **0**、所見なし |
| [stdoutにメモが混入](mixed-stdout.json) | 合成メモを `stdout` に記録 | 終了 **1**、`INVALID_JSON`。0始まりの行番号は `1` |
| [stderrに分けた版](separate-stderr.json) | 同じメモを `stderr` の行へ移動。応答自体は変更なし | 終了 **0**、所見なし |

[指定のNode.js](../../.nvmrc)で、リポジトリ直下から [既存のstdio検査CLI](../../packages/mcp-stdio-transcript-check/README.md) をそのまま実行します。ビルドやインストールは不要です。

```sh
node packages/mcp-stdio-transcript-check/src/cli.mjs docs/mcp-stdio-log-example/response-only.json
node packages/mcp-stdio-transcript-check/src/cli.mjs docs/mcp-stdio-log-example/mixed-stdout.json
node packages/mcp-stdio-transcript-check/src/cli.mjs docs/mcp-stdio-log-example/separate-stderr.json
node --test docs/mcp-stdio-log-example/smoke.test.mjs
```

## どのファイルを渡すか

- 応答を点検するには、方向を記録した `{"stream","line"}` 行の **JSON配列**を渡します。質問側の行も残すと、対応する応答を確認できます。
- 対応するログを同じJSON配列に残す場合は、実際の出力先に合わせて `stderr` と明記します。別に保存した場合は、[別ログの例](example-side-log.txt)をCLIには渡さず、要求と応答だけの配列を渡します。実データで不正な `stdout` を後から `stderr` に付け替えて、正常に見せるための手順ではありません。
- `INVALID_JSON` が出たら指摘行が通常ログか、壊れた応答かを確認します。通常ログならアプリの出力先を分けます。応答自体が不正なら、ログを分けても直らないため、メッセージを作る側を確認します。

この例は合成の `ping` と応答を保存したものです。サーバーを起動せず、送信・再生・修復も行いません。構造検査が通っても、実際の接続や各メソッドの動作までは証明しません。
