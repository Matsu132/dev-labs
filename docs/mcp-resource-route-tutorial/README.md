# MCPのリソースURIがどの宣言に合うか確かめる

同じ合成カタログで、正確な静的リソース、単一テンプレート、複数テンプレートの違いを見ます。[MCPのリソース仕様](https://modelcontextprotocol.io/specification/2025-11-25/server/resources)には静的リソースとURIテンプレートがあります。ここで示す静的優先や曖昧判定は、[既存のローカル検査](../../packages/mcp-resource-route-check/README.md)が使うルールです。実サーバーや異なるSDKの動作を保証するものではありません。

## 1. 同じカタログで3つの経路を確認

[合成カタログ](routes.json) では固定リソースが1件、テンプレートが2件です。以下の番号はすべて0から始まります。

| サンプル | 意図した経路 | このフィクスチャで分かること |
| --- | --- | --- |
| 0: `users/me` | 静的リソース0 | テンプレート0にも当てはまりますが、検査では固定URIが優先され、静的リソース0の指定に合います。 |
| 1: `users/42` | テンプレート0 | `users/{id}` だけに当てはまり、指定と一致します。 |
| 2: `users/summary` | テンプレート0 | `users/{id}` と `{group}/summary` の両方に当てはまります。意図した番号を書くだけでは曖昧さは解消しません。 |

[ルート検査のセットアップ](../../packages/mcp-resource-route-check/README.md)でCLIをビルドしてから、リポジトリ直下で実行します。Nodeは[リポジトリ指定のバージョン](../../.nvmrc)を使います。ビルド準備と異なり、実行時にネット接続は不要です。

```sh
node packages/mcp-resource-route-check/dist/src/cli.js docs/mcp-resource-route-tutorial/routes.json
```

終了コード **1**。指定した3つのうち、サンプル単位の指摘は2番の `AMBIGUOUS_SAMPLE` だけです。宣言単位では、テンプレート0と1の `OVERLAPPING_TEMPLATES`、固定リソース0とテンプレート0の `STATIC_RESOURCE_PRECEDES_TEMPLATE` も出ます。後者は設計上、固定URIを特別扱いすると明示したこの例では想定内です。

## 2. 順番でなく宣言を直す

2番目のテンプレートを `{group}/summary` から `teams/{kind}` に変えます。これで `users/` と `teams/` が別の固定セグメントになります。元の3つのサンプルと期待番号は変えません。この変更は例示用で、既存の公開ルートなら呼び出し側への影響を別途確認します。

```sh
node packages/mcp-resource-route-check/dist/src/cli.js docs/mcp-resource-route-tutorial/repaired.json
node --test docs/mcp-resource-route-tutorial/smoke.test.mjs
```

[修正版](repaired.json) では、競合とサンプル2の曖昧さが消えます。固定URIとテンプレートの重なりは残るので、`STATIC_RESOURCE_PRECEDES_TEMPLATE` のみで終了コードは引き続き **1** です。固定優先の指摘も無くしたい場合は、固定URIをテンプレートと重ならない場所へ移して、利用する側とサンプルも更新します。

どの実行も保存した文字列を照合するだけです。URIを取得せず、サーバーもツールも起動しません。
