# Python MCP SDKのプロンプト戻り値で暗黙のuser役割を見落とさない

単なる文字列と、役割を指定したMessageを混ぜる場合、役割がどこから入るかを知らないと意図した話者にならない。

同じ合成テキストを文字列、textブロック、明示したassistant Messageで与えた場合の期待roleを対照する。

Python SDKは単独の文字列や内容ブロックを `user` のメッセージとして扱います。意図した話者が `assistant` のときには、同じテキストでも明示されたメッセージを採用します。対照表はテキストが同じでも役割の根拠が違うことを固定し、ホストへメッセージを送りません。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://github.com/modelcontextprotocol/python-sdk/blob/main/src/mcp/server/mcpserver/prompts/base.py)（2026-12-04確認）。
