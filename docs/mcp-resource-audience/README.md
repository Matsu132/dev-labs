# MCP リソースの `audience` は表示の目安であり、閲覧権限ではない

架空のメモ「次回は図書館で集合」を、[同じリソースのメタデータを3通りに変えた例](audience.json)で比べます。[MCP リソース仕様](https://modelcontextprotocol.io/specification/2025-11-25/server/resources#annotations)の `audience` は想定読者を表します。以下は画面での**表示例**であり、ホストに必須の表示ルールではありません。

| 例 | 保存した値 | 画面に説明を添えるなら |
| --- | --- | --- |
| 1 | `["user"]` | **ユーザー向けの目安**：次回は図書館で集合 |
| 2 | `["assistant"]` | **アシスタント向けの目安**：次回は図書館で集合 |
| 3 | 指定なし | **推奨対象の指定なし**：次回は図書館で集合 |

ラベルは色がなくても意味が伝わる文言にします。「指定なし」は全員に閲覧を許可する意味ではなく、`["assistant"]` も人に閲覧させない設定ではありません。閲覧可否は `audience` とは別に決まります。

## 保存済みの形状だけ確認する

Node.js 26.14.0 でリポジトリルートから実行します。フィクスチャは[既存チェッカー](../../packages/mcp-content-annotation-check/README.md)が要求する `2026-07-28` のローカル形式で、3通りのメタデータだけを含みます。

```sh
node packages/mcp-content-annotation-check/index.mjs docs/mcp-resource-audience/audience.json
```

終了コードは **0**、出力は `{"findings":[]}` です。これは3通りともメタデータの形に問題がないという意味です。表示・配信・実際の閲覧可否は検証していません。メモ本文、アカウント、サーバーにはアクセスしません。
