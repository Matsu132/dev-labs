# 保存したMCP注釈で優先度ゼロの消失を検出する

[MCPの注釈仕様](https://modelcontextprotocol.io/specification/2026-07-28/server/resources#annotations)では、`priority` は任意の数値です。`0` を明示すると最低の優先度を示しますが、省略から優先度は読み取れません。[Go SDK v1.9.0](https://github.com/modelcontextprotocol/go-sdk/releases/tag/v1.9.0)（2026-11-30）は、ゼロを明示的に設定・判別する `SetPriority` と `HasPriority` を公開しています。

同じ合成項目の保存前後を利用者が事前に対応付け、`before` と `after` にそれぞれ注釈オブジェクト（注釈なしは空オブジェクト）を置きます。`zeroRetained` は `0` が `0` のまま、`zeroOmitted` は `0` が省略に変わった場合です。両方省略は `bothOmitted`、不正値または不正な注釈は `invalid`、それ以外は `other` として、それぞれ一件だけ数えます。型違い、`null`、範囲外は省略とは扱いません。

```sh
node --test docs/dec5-mcp-priority-zero/check.test.mjs
```

この例は任意フィールドの保存だけを確認します。単一の保存結果の型を検証する既存チェッカーは変更しません。SDK起動、通信、優先順位の決定、クライアント上の表示や動作の確認は行いません。
