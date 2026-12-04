# Go MCP SDKのResourceContentsでBlobの二重Base64化を避ける

Go SDKは文字列をTextに、生のバイト列をBlobに置く。BlobはSDKが送る段階でBase64化する。[65,66]の表を見比べ、事前に符号化した文字列と元バイトを取り違えない。画像や実成果物は不要。

[合成の比較表](cases.json) は期待値資料であり、SDK・サーバー・ネットワークを起動していません。

[公式Go SDK資料](https://github.com/modelcontextprotocol/go-sdk/blob/main/docs/server.md)（2026-12-04確認）。
