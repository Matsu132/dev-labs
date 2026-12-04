# MCP 結果バッチ: 入力エラーとスキーマ違反を切り分ける

[GitHub Actions の終了コード](https://docs.github.com/en/actions/how-tos/create-and-publish-actions/set-exit-codes)では非ゼロが失敗です。どちらも同じ失敗表示になり得ますが、MCP Result Contract Check の `--batch` モードでは入力ファイルを直すべきか、結果の値を直すべきかを終了コードと JSON レポートで判別できます。

[既存チェッカーをビルド](../../packages/mcp-result-contract-check/README.md#quick-start--日本語導入)し、Node.js 26.14.0 でリポジトリルートから次の各行を**個別に**実行します。合成結果だけを読み、サーバー接続や CI の追加は不要です。

```sh
node packages/mcp-result-contract-check/dist/src/cli.js --batch docs/mcp-batch-result-triage/schema.json docs/mcp-batch-result-triage/valid.json docs/mcp-batch-result-triage/schema-finding.json docs/mcp-batch-result-triage/malformed.txt
node packages/mcp-result-contract-check/dist/src/cli.js --batch docs/mcp-batch-result-triage/schema.json docs/mcp-batch-result-triage/valid.json docs/mcp-batch-result-triage/schema-finding.json docs/mcp-batch-result-triage/valid.json
node packages/mcp-result-contract-check/dist/src/cli.js --batch docs/mcp-batch-result-triage/schema.json docs/mcp-batch-result-triage/valid.json docs/mcp-batch-result-triage/valid.json docs/mcp-batch-result-triage/valid.json
```

| 手順 | 終了コード | 標準出力の `results` |
| --- | ---: | --- |
| 1. 正常・型違い・壊れた JSON を混在 | 2 | `index: 0` は所見なし、`index: 1` は `SCHEMA_type`、`index: 2` は `INVALID_INPUT` |
| 2. 壊れた入力だけを正常な結果に交換 | 1 | `index: 1` の `SCHEMA_type` だけが残る |
| 3. 型違いの結果も正常な結果に交換 | 0 | 3 件とも所見なし |

`index` はスキーマを除いた結果ファイルの引数順を 0 から数えた番号です。バッチは個々の結果ファイルで入力エラーに遭っても、残りの結果を調べて一覧を返します。この例では 2 が 1 に優先し、バッチの所見にはファイル名やフィールドのパスが載りません。上の 2 は結果ファイル単位の例です。CLI の引数や共有スキーマファイルを読み込めない場合は、一覧なしで終わることがあります。

実際の修正では、まず `INVALID_INPUT` の位置にある結果ファイルが読める有効な JSON かを確認します。次に `SCHEMA_type` の結果をスキーマと比べます。この例では `quantity` が整数であるべきところ、文字列になっています。結果を直したら、同じバッチを再実行します。

```sh
node --test docs/mcp-batch-result-triage/smoke.test.mjs
```
