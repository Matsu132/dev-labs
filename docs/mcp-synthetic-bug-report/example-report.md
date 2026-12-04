# 記入済みの合成例：重複したツール名

この記入例は現行挙動と期待が一致する正常な検査例です。未確認の不具合を主張するためのものではありません。

## 実行環境

- パッケージ: `mcp-catalog-lint` / `0.1.0`
- 入力: 既定の `snapshot` 形式、架空の合成カタログ
- 出力: JSON（`--format json`）
- 手元の確認: Node 24.22.3で取得済みのCLIソースを同じ合成JSONの標準入力で実行。通常のビルド済みCLIの例は次のとおり（リポジトリ指定のNode環境を使用）。

```sh
node packages/mcp-catalog-lint/dist/cli.js --format json docs/mcp-synthetic-bug-report/catalog.json
```

## 合成カタログ

[添付用の架空データ](catalog.json)は同じツール名を2件だけ含みます。

```json
{
  "tools": [
    {
      "name": "memo-preview",
      "inputSchema": {
        "type": "object"
      }
    },
    {
      "name": "memo-preview",
      "inputSchema": {
        "type": "object"
      }
    }
  ]
}
```

## 期待した結果

- CLI終了コード: `1`
- 固定診断コード: `DUPLICATE_NAME`
- 合成JSON内の位置: `$.tools[1].name`

## 実際の結果

- CLI終了コード: `1`
- 固定診断コード: `DUPLICATE_NAME`
- 合成JSON内の位置: `$.tools[1].name`
- 期待との差: なし

この記入方法だけを流用し、自分の報告には意図的に作成した合成データと実際に観測した結果を入れてください。
