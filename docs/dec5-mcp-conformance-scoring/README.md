# 保存したMCP適合性結果を仕様版ごとに読む

[MCP conformanceの要件セット](https://github.com/modelcontextprotocol/conformance/blob/main/README.md#conformance-requirements)は、仕様版ごとの必須項目を定義します。[公式の結果の読み方](https://github.com/modelcontextprotocol/conformance/blob/main/README.md#reading-the-result)では、実行された採点外の項目と未測定の項目を区別します。

この例の合成JSONでは、`revision` と `id` の組で結果を識別します。`kind` は `required` または `not-scored`、`outcome` は `passed`・`failed`・`not-measured` のいずれかです。必須項目で未測定がある版には `requiredCoverageComplete: false` を付けます。必須の測定済み結果を分子・分母で示しますが、`1/1` が表示されても未測定があれば、必須全体の合格を示しません。測定済み必須がなければ比率は `null` です。

採点外の失敗は `notScoredFailed` に残し、必須の分子・分母には加えません。未測定は種類別に数えます。入力にない項目の存在や対象範囲は推定しません。

```sh
node --test docs/dec5-mcp-conformance-scoring/check.test.mjs
```

公式ツールの生JSONを直接読むものではありません。適合テスト、通信、設定・権限の確認、SDKのTier判定は行いません。
