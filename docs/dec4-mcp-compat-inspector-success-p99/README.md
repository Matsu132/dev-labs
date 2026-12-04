# 保存したInspector計測結果で成功p99と失敗件数を分けて表示する

Inspectorの公式CLIガイドでは成功時間の分布は `latencyMs`、失敗時間の分布は `errorLatencyMs` です。成功p99はスループットや全件成功の証明ではありません。失敗件数には実行結果のエラーと結果を返さなかったエラーの両方を数えます。成功0件の `latencyMs: null` は0msではなく「p99なし」です。

[合成データ](cases.json)と[小さな読解例](interpret.mjs)は、実際のInspector出力の全スキーマを検証するものではありません。合成記録の読み分けだけを確認します。

```sh
node --test docs/dec4-mcp-compat-inspector-success-p99/interpret.test.mjs
```

[一次資料](https://github.com/modelcontextprotocol/inspector/blob/main/clients/cli/README.md)（2026-12-04確認）。実ツール、サーバー接続や負荷テストは行いません。
