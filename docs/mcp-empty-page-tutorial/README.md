# 空のページを一覧の終わりと取り違えない

[保存した合成ログ](recording.json)では、MCPの一覧が3ページに分かれています。[MCPのページ送り仕様](https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination)では、続きがあるときは応答の `nextCursor` を次の要求に渡します。件数だけでは終端を判断できません。

| ページ | 内容 | 次の判断 |
| --- | --- | --- |
| 1 | A | 続きのカーソルがあるので、2ページ目へ進む。 |
| 2 | 0件 | 空でも、空でない続きのカーソルがあるので、3ページ目へ進む。 |
| 3 | B | `nextCursor` が省略されているので終端。 |

`requestCursor` はオフラインCLIの記録形式で使うフィールドです。実際のMCP要求では `cursor` です。例のカーソル値は合成データであり、数字や名前に意味を持たせず、受け取った値をそのまま扱います。

## 実際のオフラインCLIで比較

[Pagination Guardの手順](../../packages/mcp-pagination-guard/README.md)でCLIをビルドしてから、リポジトリ直下で[指定のNode](../../.nvmrc)を使って実行します。

```sh
node packages/mcp-pagination-guard/bin/replay.mjs docs/mcp-empty-page-tutorial/recording.json
node packages/mcp-pagination-guard/bin/replay.mjs --max-pages 2 --diagnostics docs/mcp-empty-page-tutorial/recording.json
```

- 既定の上限（100ページ・10,000件）での例は終了コード **0**、`{"pages":3,"items":2}`。このCLIは項目名ではなく件数を返します。記録上の2件は A と B です。
- 2ページ上限は終了コード **1**、`{"code":"PAGE_LIMIT","pageIndex":2}`。番号は0始まりなので、取得前に止まったのは3ページ目です。ここでAだけを完全な一覧として使わないでください。出力にも途中の項目や件数は載りません。

```sh
node --test docs/mcp-empty-page-tutorial/smoke.test.mjs
```

同じ合成ログをオフラインで再生するだけです。サーバーへ接続せず、実際の一覧は取得しません。
