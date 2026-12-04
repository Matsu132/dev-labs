# C# MCPリソースで単体の戻り値と配列化したcontentsを照合する

C# SDKは単一文字列を1個のTextResourceContentsにし、文字列列は文字列ごとにTextResourceContentsを作る。あらかじめReadResourceResultを返す場合はその構造を利用する。SDK入力の型名とwireでの要素個数は別の欄として確認する。

[合成の比較表](cases.json) は期待値資料で、SDK・サーバー・ネットワークは動かしていません。

[一次資料](https://github.com/modelcontextprotocol/csharp-sdk/blob/main/src/ModelContextProtocol.Core/Server/McpServerResource.cs)（2026-12-04確認）。
