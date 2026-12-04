# 合成 MCP 結果の structuredContent を情報を落とさずに判定

2025-11-25 の結果プロファイルで `structuredContent` は省略可能なオブジェクトです。合成ケースで省略・明示 null・配列・オブジェクトを区別し、オブジェクト内部の null を保持します。不正形を成功扱いにせず、そのまま保持できることを確認するオンボーディング例です。

```sh
GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off go test -count=1 .
```

[MCP Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [Go RawMessage](https://pkg.go.dev/encoding/json#RawMessage)
