# Python MCP SDK v2でサーバー初期化の位置引数ずれを防ぐ

v1の2番目は `instructions`、v2の2番目は `title`。名称以外の値にはキーワードを付け、`instructions` と `website_url` が別の欄に入らないようにする。次の表は見直す引数の順序と、二つの意図の保持例。

[保存した合成対照表](cases.json) は期待値を記述するだけで、SDKを呼んだ結果ではありません。実サーバーを起動せず、ローカルのオフライン資料として確認できます。

[一次資料](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
