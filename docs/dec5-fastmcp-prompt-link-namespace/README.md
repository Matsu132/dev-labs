# 名前空間付きプロンプトで、参照リンクだけが変わったか確認する

[FastMCP v4.2.7](https://github.com/PrefectHQ/fastmcp/releases/tag/v4.2.7)（2026-12-04 UTC）の[修正PR #6836](https://github.com/PrefectHQ/fastmcp/pull/6836)は、名前空間付きプロンプトが返す参照リンクのURIに接頭辞を付け、ほかの本文・ロール・説明・メタデータを維持する変更を説明しています。これは当該版の挙動です。

[合成例](cases.json)では、変換前の応答と、メッセージ位置ごとに独立に指定した期待URIを基に、変換後を比較します。参照リンクのURIにだけ差分を許します。1段・2段の名前空間を例にし、2段のうち一方を落とした場合は不一致です。テキストに同じURIがあっても変更対象ではなく、本文付きの埋め込みリソースもこの比較では変更しません。

```sh
node --test docs/dec5-fastmcp-prompt-link-namespace/check.test.mjs
```

[参照リンクと本文の区別](../dec4-mcp-compat-prompt-resource-content-vs-link/)とは別に、変換前後の差分を検証する例です。URIの作り方・到達性、FastMCPの実行、サーバー接続、リソースの読取りは検証しません。
