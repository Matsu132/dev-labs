# MCP出力の2要素配列をDraft-07と2020-12で書き分ける

MCPツールの成功結果はオブジェクトのままにして、その中の `parts` を「文字列、整数」のちょうど2要素とします。宣言するJSON Schemaの版に合わせて、位置ごとの型を書くキーワードを選びます。[JSON Schemaの配列ガイド](https://json-schema.org/understanding-json-schema/reference/array)に両方の書き方があります。

| 版 | 位置ごとの型 | 余分な3番目以降 | 2要素そろえる |
| --- | --- | --- | --- |
| [Draft-07](draft-07.json) | `items` にスキーマの配列 | `additionalItems: false` | `minItems: 2` |
| [2020-12](draft-2020-12.json) | `prefixItems` にスキーマの配列 | `items: false` | `minItems: 2` |

どちらも `$schema` で版を明示しています。既存のResult Contract Checkは版を省略すると2020-12を使います。Draft-07の `items` 配列を2020-12のスキーマにそのまま貼り付けないでください。また、位置ごとの型を定義するだけでは要素の存在までは要求しないため、この例では下限も指定しています。

## 同じ2つの保存結果を検査する

[既存チェッカーのセットアップ](../../packages/mcp-result-contract-check/README.md)でビルドし、リポジトリ直下から[指定のNode.js](../../.nvmrc)で実行します。

```sh
node packages/mcp-result-contract-check/dist/src/cli.js docs/mcp-tuple-schema-tutorial/draft-07.json docs/mcp-tuple-schema-tutorial/result-valid.json
node packages/mcp-result-contract-check/dist/src/cli.js docs/mcp-tuple-schema-tutorial/draft-2020-12.json docs/mcp-tuple-schema-tutorial/result-valid.json
node packages/mcp-result-contract-check/dist/src/cli.js docs/mcp-tuple-schema-tutorial/draft-07.json docs/mcp-tuple-schema-tutorial/result-bad-second.json
node packages/mcp-result-contract-check/dist/src/cli.js docs/mcp-tuple-schema-tutorial/draft-2020-12.json docs/mcp-tuple-schema-tutorial/result-bad-second.json
node --test docs/mcp-tuple-schema-tutorial/smoke.test.mjs
```

- 正常例の `["note", 2]` はどちらの版でも終了 **0**、所見なし。
- 第2要素だけを文字列にした `["note", "2"]` はどちらも終了 **1**、`SCHEMA_type`。位置はJSON Pointerの `/parts/1`（0始まり）です。文字列の互換表現も構造化結果と同じ値にしてあるので、この例では型の差だけを検査できます。

これはローカルの合成データです。スキーマの参照先を取得せず、ツールやサーバーは起動しません。
