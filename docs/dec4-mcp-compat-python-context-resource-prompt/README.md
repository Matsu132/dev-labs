# Python MCP SDK v2でプロンプト・リソースのContextを宣言引数にする

v2では `get_context()` が削除され、リソースやプロンプトが必要とするコンテキストは注釈が `Context` の引数経由で受け取る。SDKは注釈で区別するので、引数名を固定する必要はない。表の `contextParameter` は公開するテンプレート引数ではない。

[保存した合成対照表](cases.json) は期待値を記述するだけで、SDKを呼んだ結果ではありません。実サーバーを起動せず、ローカルのオフライン資料として確認できます。

[一次資料](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
