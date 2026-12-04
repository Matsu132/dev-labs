# Python MCP SDK v2でリソースDTOのsnake_caseをワイヤー形式と区別する

v2のPython属性名はsnake_caseだが、JSONワイヤーのキーはcamelCaseのまま。自前でPydanticモデルから保存資料を作る場合は、通常ダンプと `model_dump(by_alias=True)` のどちらを保存したか明記する。合成表では `mime_type` / `mimeType` の名前だけを対照し、本文は変えない。

[保存した合成対照表](cases.json) は期待値を記述するだけで、SDKを呼んだ結果ではありません。実サーバーを起動せず、ローカルのオフライン資料として確認できます。

[一次資料](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
