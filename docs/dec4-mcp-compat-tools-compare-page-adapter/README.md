# 保存済みtools/listを条件別比較用の名前一覧へ明示的に変換する

保存した1ページの `result.tools[].name` から、[#605の比較器](https://github.com/Matsu132/dev-labs/issues/605) の片側入力 `{condition,tools}` を作ります。条件ラベルは作者が別に渡す架空値です。Inspectorの表示と保存データの取り込みは別の段階であり、条件や認可の意味はこのアダプターが推測しません。

この合成プロフィールは仕様2026-07-28の成功JSON-RPC包絡1件を扱います。名前は既存比較器で利用する ASCII 英数字・アンダースコア・ピリオド・ハイフン、最大128文字の範囲に限定します。順序は維持します。空一覧は有効、無効名前と重複は別コード、継続カーソルがあるページは全件に見せないため比較入力を生成しません。元の説明、引数スキーマ、カーソル文字列は出力しません。

[Inspector CLI公式README](https://github.com/modelcontextprotocol/inspector/blob/main/clients/cli/README.md) も参照。

[合成データ](cases.json)と[変換例](interpret.mjs)を検証する:

```sh
node --test docs/dec4-mcp-compat-tools-compare-page-adapter/interpret.test.mjs
```

[一次資料](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#listing-tools)（2026-12-04確認）。SDK・Inspector・実サーバーや認証情報は使用しません。
