# MCPプロンプトの参照リンクと埋め込み本文を読取り済みとして混同しない

prompts/getのメッセージには本文を含まない参照と、内容を持つ埋め込みがある。同じURIの保存だけから本文の有無を見分ける合成表を示す。URIの到達性確認や転送は行わない。

[合成の比較表](cases.json) は説明用です。

[公式MCP 2026-07-28仕様](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts)（2026-12-04確認）。
