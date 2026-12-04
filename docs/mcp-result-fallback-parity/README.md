# MCP ツール結果: 構造化データとテキスト代替を揃える

構造化結果の数量だけを更新すると、テキストしか読まないクライアントには古い数量が残ります。[MCP 2025-11-25 の仕様](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#structured-content)は、後方互換性のため、構造化結果を返す場合に同じ内容を JSON に直列化したテキストブロックでも返すことを推奨しています（SHOULD）。

## 同じスキーマで3パターンを比べる

例は鉛筆の数量を表す架空の保存済み結果です。全ケースで `structuredContent` は同じで、同じ [スキーマ](schema.json)に適合します。変更するのはテキスト代替だけです。リポジトリルートで、Node.js 26.14.0 と[既存チェッカーのビルド](../../packages/mcp-result-contract-check/README.md#quick-start--日本語導入)を用意して実行します。サーバーには接続せず、ツールは実行しません。

```sh
node packages/mcp-result-contract-check/dist/src/cli.js docs/mcp-result-fallback-parity/schema.json docs/mcp-result-fallback-parity/matching.json
node packages/mcp-result-contract-check/dist/src/cli.js --fail-on-warning docs/mcp-result-fallback-parity/schema.json docs/mcp-result-fallback-parity/matching.json
node packages/mcp-result-contract-check/dist/src/cli.js docs/mcp-result-fallback-parity/schema.json docs/mcp-result-fallback-parity/missing.json
node packages/mcp-result-contract-check/dist/src/cli.js --fail-on-warning docs/mcp-result-fallback-parity/schema.json docs/mcp-result-fallback-parity/missing.json
node packages/mcp-result-contract-check/dist/src/cli.js docs/mcp-result-fallback-parity/schema.json docs/mcp-result-fallback-parity/different.json
node packages/mcp-result-contract-check/dist/src/cli.js --fail-on-warning docs/mcp-result-fallback-parity/schema.json docs/mcp-result-fallback-parity/different.json
```

警告を失敗扱いにしたコマンドは終了コード 1 を返します。各行を個別に実行してください。

| 保存済み結果 | テキスト代替 | 通常の終了コード | 厳格時の終了コード | 所見 |
| --- | --- | --- | --- | --- |
| [一致](matching.json) | 数量は同じ 2。JSON のキー順だけ異なる | 0 | 0 | なし |
| [なし](missing.json) | テキストブロックなし | 0 | 1 | `MISSING_MATCHING_TEXT_FALLBACK` |
| [値違い](different.json) | JSON として有効だが数量が 1 のまま | 0 | 1 | `MISSING_MATCHING_TEXT_FALLBACK` |

チェッカーは個々のテキストブロックを JSON として読み、構造化結果と同じ値を持つブロックを探します。この警告だけでは「代替なし」と「値違い」を区別しません。`--fail-on-warning` で変わるのは終了コードだけで、レポート内の所見はどちらも warning のままです。

## 直す場所

- **代替なし:** 結果を組み立てる箇所で、構造化結果を直列化したテキストブロックを追加します。
- **値違い:** テキストを別の値から組み立てず、同じ結果オブジェクトから `structuredContent` とテキスト代替の両方を生成します。スキーマや構造化結果を古いテキストに合わせて変更する必要はありません。

修正後は厳格モードで再確認します。これは保存済み結果の2表現を検査する例で、実際のクライアント表示やプロトコル全体の適合性は確認しません。

```sh
node --test docs/mcp-result-fallback-parity/smoke.test.mjs
```
