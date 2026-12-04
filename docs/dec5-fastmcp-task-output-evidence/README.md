# FastMCPの直接実行とバックグラウンド実行の出力を照合する

直接実行の成功だけでは、同じツールをバックグラウンドで動かした場合の最終出力までは確認できません。逆に、タスクの受付で得た応答は、最終結果が出力契約に合った証拠ではありません。

[FastMCP v4.2.7のリリースノート](https://github.com/PrefectHQ/fastmcp/releases/tag/v4.2.7)（2026-12-04 UTC）と[修正PR #6467](https://github.com/PrefectHQ/fastmcp/pull/6467)によると、この版ではツールの出力スキーマと一致しない明示的なバックグラウンドタスク結果を、直接呼び出しと同様に拒否します。他の版やSDKの挙動については、この例では確認しません。

[合成ケース](cases.json)は、整数 `count` を必須とする単純な出力契約を使います。直接結果にも明示的な最終タスク結果にも同じ条件を当てます。

| 記録した観測 | 判定 |
| --- | --- |
| 出力値があり、契約と一致 | `matches-contract` |
| 出力値があり、必須項目や型が不一致 | `output-mismatch` |
| SDKがスキーマ不一致として拒否した記録がある | `schema-rejection-observed` |
| 受付のみ、または他の理由で失敗して出力値がない | `output-unobserved` |

出力値の不一致は、この例での照合結果です。SDKによる拒否が観測されたこととは区別します。判定は一般的なJSON Schemaエンジンではなく、固定の合成契約の確認です。

```sh
node --test docs/dec5-fastmcp-task-output-evidence/check.test.mjs
```

実際のMCPサーバーやタスクの起動、FastMCPの導入、通信は行いません。既存の [結果契約チェッカー](../../packages/mcp-result-contract-check/) に変更はありません。
