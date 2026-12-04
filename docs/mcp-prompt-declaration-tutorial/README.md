# MCPプロンプトの宣言・引数・保存メッセージを順に確かめる

架空のメモ用プロンプト `note_outline` だけを使います。[MCPのプロンプト仕様](https://modelcontextprotocol.io/specification/2025-11-25/server/prompts)には引数の宣言と返却メッセージがあります。この例のCLIが検査するのは[2026-07-28版](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts)の保存形式です。

1. **宣言:** `catalog.prompts[0]` の名前と、必須の `topic` を確認します。プロンプト名が正しくても必須引数を満たしたとは限りません。
2. **引数:** `exchanges[0].request.params.arguments` の `topic` が文字列として指定されているか確認します。
3. **保存メッセージ:** `exchanges[0].response.result` の `resultType` が `complete` で、`messages[0].role` が許される `user` または `assistant` かを確認します。役割は話者を示すもので、この練習ではメッセージを解釈・送信しません。

## 同じ宣言から3例を比べる

| 保存例 | 変更箇所 | 終了コードと所見 |
| --- | --- | --- |
| [正常](valid.json) | なし。引数 `topic` とメッセージの `user` ロールが存在 | **0**、所見なし |
| [引数不足](missing-topic.json) | 要求の `arguments.topic` だけを削除 | **1**、交換0の `MISSING_REQUIRED_ARGUMENTS`。要求の引数を直します。 |
| [ロール違い](wrong-role.json) | 応答の `messages[0].role` だけを `viewer` に変更 | **1**、交換0・メッセージ0の `INVALID_ROLE`。応答側で本来の話者を確認して直します。 |

[指定のNode.js](../../.nvmrc)で、リポジトリ直下から[既存のCLI](../../packages/mcp-prompt-get-check/README.md)を実行します。ビルドは不要です。

```sh
node packages/mcp-prompt-get-check/index.mjs docs/mcp-prompt-declaration-tutorial/valid.json
node packages/mcp-prompt-get-check/index.mjs docs/mcp-prompt-declaration-tutorial/missing-topic.json
node packages/mcp-prompt-get-check/index.mjs docs/mcp-prompt-declaration-tutorial/wrong-role.json
node --test docs/mcp-prompt-declaration-tutorial/smoke.test.mjs
```

`outcomes.complete` は3例とも1です。完了応答の容器を読めた件数であり、引数やロールの検査に通った件数ではありません。CLIは事前に組にした合成データの形を検査するだけで、MCPサーバーの起動、要求の実行、テンプレートの展開、モデルへの送信は行いません。
