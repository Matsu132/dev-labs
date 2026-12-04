# Python MCP SDKでリソース返却値の変換とMIMEラベルを独立して点検する

Python SDKは文字列をtext、bytesをbase64のblob、それ以外をJSONテキストに変える一方、`mime_type` を返却値から推定しない。辞書の例では、MIME未指定と明示のどちらもtextだがラベルが異なる。バイト列の行も推定した結果ではなく説明用の記録。

[保存した合成対照表](cases.json) は期待値を記述するだけで、SDKを呼んだ結果ではありません。実サーバーを起動せず、ローカルのオフライン資料として確認できます。

[一次資料](https://github.com/modelcontextprotocol/python-sdk/blob/main/docs/servers/resources.md)（2026-12-04確認）。
